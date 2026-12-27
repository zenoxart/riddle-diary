"""Kleiner Helfer für die optionale Spracherkennung (Vosk hat kein fertiges Node-Paket)."""
import sys

vendor, model = sys.argv[1:3]
sys.path.append(vendor)
import vosk  # noqa: E402

vosk.SetLogLevel(-1)
rec = vosk.KaldiRecognizer(vosk.Model(model), 16000)
rec.AcceptWaveform(sys.stdin.buffer.read())
print(rec.FinalResult())
