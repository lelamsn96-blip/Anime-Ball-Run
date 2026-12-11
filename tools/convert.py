"""Prepare singing-voice-converted songs before anyone plays them.

source song -> Demucs (vocals / instrumental) -> Seed-VC singing conversion into an
original synthetic voice (made with espeak-ng, nobody's real voice) -> mix -> checks.
A voice is listed in assets/songs/manifest.json only if it passes the checks.

Usage: python3 tools/convert.py --seed-vc PATH [--work DIR]
"""
import argparse, difflib, glob, json, os, re, subprocess, sys, urllib.request

import librosa
import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
REFERENCE_TEXT = ('The quick amber fox sings over quiet hills. Bright morning light, a slow blue river, '
                  'and every voice you love to hear. How far can one melody carry us today?')

def sh(*cmd, cwd=None):
    print('+', ' '.join(cmd), flush=True)
    subprocess.run(cmd, check=True, cwd=cwd)

def load(path, sr=SR):
    return librosa.load(path, sr=sr, mono=True)[0]

def envelope(x, sr):
    return librosa.feature.rms(y=x, frame_length=2048, hop_length=sr // 100)[0]

def quality(source, converted, sr=16000):
    """Compare the original vocal stem with the converted one."""
    m = min(len(source), len(converted))
    # Run expensive pitch analysis on a representative 25-second excerpt rather
    # than the entire song. Full-track pyin was the main CPU bottleneck.
    excerpt = min(m, SR * 25)
    start = max(0, (m - excerpt) // 2)
    source_part = source[start:start + excerpt]
    converted_part = converted[start:start + excerpt]
    a, b = (librosa.resample(x, orig_sr=SR, target_sr=sr) for x in (source_part, converted_part))
    ea, eb = envelope(a, sr), envelope(b, sr)
    usable = min(len(ea), len(eb))
    ea, eb = ea[:usable], eb[:usable]
    lags = range(-30, 31)  # 10 ms steps
    corr = [np.corrcoef(ea[30:-30], np.roll(eb, -lag)[30:-30])[0, 1] for lag in lags]
    corr = [float(x) if np.isfinite(x) else -1.0 for x in corr]
    best = int(np.argmax(corr))
    f0a, f0b = (librosa.pyin(x, fmin=65, fmax=1100, sr=sr, frame_length=1024)[0] for x in (a, b))
    both = ~np.isnan(f0a) & ~np.isnan(f0b)
    cents = 1200 * np.log2(f0b[both] / f0a[both])
    cents = (cents + 600) % 1200 - 600  # an octave shift keeps the melody
    return {
        'duration_difference_s': round(abs(len(source) - len(converted)) / SR, 3),
        'peak': round(float(np.abs(converted).max()), 3),
        'rms': round(float(np.sqrt(np.mean(converted ** 2))), 4),
        'timing_lag_ms': lags[best] * 10,
        'loudness_envelope_correlation': round(float(corr[best]), 3),
        'pitch_within_1_semitone': round(float(np.mean(np.abs(cents) < 100)), 3) if both.any() else 0.0,
        'sample_similarity_to_source': round(float(abs(np.corrcoef(source[:m], converted[:m])[0, 1])), 3),
    }

def failures(q):
    rules = [('duration differs', q['duration_difference_s'] > 0.5),
             ('silent output', q['rms'] < 0.005),
             ('timing drifts', abs(q['timing_lag_ms']) > 100),
             ('dynamics lost', q['loudness_envelope_correlation'] < 0.6),
             ('melody lost', q['pitch_within_1_semitone'] < 0.6),
             ('voice unchanged', q['sample_similarity_to_source'] > 0.9)]
    return [name for name, bad in rules if bad]

def transcriber():
    from transformers import pipeline
    asr = pipeline('automatic-speech-recognition', model='openai/whisper-base.en', chunk_length_s=30)
    return lambda x: re.findall(r"[a-z']+", asr({'raw': librosa.resample(x, orig_sr=SR, target_sr=16000), 'sampling_rate': 16000})['text'].lower())

def main():
    args = argparse.ArgumentParser()
    args.add_argument('--seed-vc', required=True)
    args.add_argument('--work', default='/tmp/voice-work')
    args = args.parse_args()
    work = os.path.abspath(args.work)
    os.makedirs(work, exist_ok=True)
    out = os.path.join(ROOT, 'assets', 'songs')
    config = json.load(open(os.path.join(ROOT, 'tools', 'voices.json')))
    manifest, report = {'songs': []}, {}
    print('Preparing synthetic reference voices...', flush=True)
    words = transcriber()

    for voice in config['voices']:
        voice['reference'] = os.path.join(work, voice['id'] + '.wav')
        sh('espeak-ng', '-v', voice['espeak'], '-p', str(voice['pitch']), '-s', '140', '-w', voice['reference'], REFERENCE_TEXT)

    for song in config['songs']:
        print('Starting song:', song['title'], flush=True)
        raw, wav = os.path.join(work, song['id'] + '.src'), os.path.join(work, song['id'] + '.wav')
        agent = 'AnimeBallRun/1.0 (https://github.com/' + os.environ.get('GITHUB_REPOSITORY', 'local') + ')'
        request = urllib.request.Request(song['source'], headers={'User-Agent': agent})
        with urllib.request.urlopen(request, timeout=120) as response, open(raw, 'wb') as f:
            f.write(response.read())
        sh('ffmpeg', '-v', 'error', '-y', '-i', raw, '-ar', str(SR), wav)
        sh(sys.executable, '-m', 'demucs', '--two-stems=vocals', '-o', os.path.join(work, 'stems'), wav)
        stems = os.path.join(work, 'stems', 'htdemucs', song['id'])
        vocals, backing = load(os.path.join(stems, 'vocals.wav')), load(os.path.join(stems, 'no_vocals.wav'))
        print('Separated stems; transcribing source vocals...', flush=True)
        source_words = words(vocals)
        entry = {k: song[k] for k in ('id', 'title', 'artist', 'license', 'page')}
        entry['voices'] = []
        report[song['id']] = {'seconds': round(len(vocals) / SR, 1), 'source_words': len(source_words), 'voices': {}}
        for voice in config['voices']:
            print('Converting voice:', voice['name'], flush=True)
            result = os.path.join(work, 'vc', song['id'], voice['id'])
            try:
                sh(sys.executable, 'inference.py', '--source', os.path.join(stems, 'vocals.wav'), '--target', voice['reference'],
                   '--output', result, '--diffusion-steps', '30', '--length-adjust', '1.0', '--inference-cfg-rate', '0.7',
                   '--f0-condition', 'True', '--auto-f0-adjust', 'False', '--semi-tone-shift', str(voice['semitones']),
                   '--fp16', 'False', cwd=args.seed_vc)
                outputs = glob.glob(os.path.join(result, 'vc_*.wav'))
                if not outputs:
                    raise RuntimeError('Seed-VC completed without producing a vc_*.wav file')
                converted = load(outputs[0])
                print('Checking timing and melody on a 25-second excerpt...', flush=True)
                q = quality(vocals, converted)
                q['lyrics_word_match'] = round(difflib.SequenceMatcher(None, source_words, words(converted)).ratio(), 3)
                q['failed_checks'] = failures(q)
            except Exception as error:  # one broken voice must not hide the others' results
                q = {'failed_checks': [f'conversion error: {error}']}
            report[song['id']]['voices'][voice['id']] = q
            json.dump(report, open(os.path.join(work, 'report.json'), 'w'), indent=1)
            print(voice['id'], q, flush=True)
            if q['failed_checks']:
                continue
            level = np.sqrt(np.mean(vocals ** 2)) / max(q['rms'], 1e-6)
            n = len(backing)
            mix = backing + np.pad(converted, (0, max(0, n - len(converted))))[:n] * level
            mix *= min(1.0, 0.97 / np.abs(mix).max())
            mixed = os.path.join(work, f"{song['id']}-{voice['id']}-mix.wav")
            sf.write(mixed, mix, SR)
            name = f"{song['id']}-{voice['id']}.mp3"
            sh('ffmpeg', '-v', 'error', '-y', '-i', mixed, '-ac', '1', '-b:a', '112k', os.path.join(out, name))
            sh('ffmpeg', '-v', 'error', '-y', '-i', mixed, '-lavfi', 'showspectrumpic=s=900x260', os.path.join(work, f"{voice['id']}-mix.png"))
            entry['voices'].append({'id': voice['id'], 'name': voice['name'], 'url': 'assets/songs/' + name})
        entry['status'] = 'converted' if entry['voices'] else 'failed'
        manifest['songs'].append(entry)

    json.dump(manifest, open(os.path.join(out, 'manifest.json'), 'w'), indent=1)
    print(json.dumps(report, indent=1))
    if not any(s['voices'] for s in manifest['songs']):
        sys.exit('No voice passed the checks')

if __name__ == '__main__':
    main()
