"""Strict curated Vietnamese CSV admission; never modifies source annotations."""
import csv
from functools import lru_cache
from app.preprocessing import normalize

LABELS = ["SAFE", "SCAM"]
SPLITS = {"train", "validation", "test"}


@lru_cache(maxsize=1)
def language_detector():
    from langdetect.detector_factory import DetectorFactory, PROFILES_DIRECTORY
    factory = DetectorFactory()
    factory.seed = 42
    factory.load_profile(PROFILES_DIRECTORY)
    return factory


def is_vietnamese(text):
    detector = language_detector().create()
    detector.append(text)
    predictions = detector.get_probabilities()
    return bool(predictions and predictions[0].lang == "vi" and predictions[0].prob >= .8)


def read_records(path):
    records, texts, groups = [], set(), {}
    with path.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        required = {"text", "label", "split", "language", "group_id"}
        if not required.issubset(reader.fieldnames or []):
            raise ValueError("Expected CSV columns text,label,split,language,group_id")
        for line, row in enumerate(reader, 2):
            if None in row or any(value is None for value in row.values()):
                raise ValueError(f"Malformed CSV line {line}")
            text = normalize(row["text"])
            label, split = row["label"], row["split"]
            group = row["group_id"].strip()
            if not text or label not in LABELS or split not in SPLITS or not group:
                raise ValueError(f"Invalid training record at line {line}")
            # Require both curator metadata and a deterministic language sanity check.
            if row["language"] != "vi" or not is_vietnamese(text):
                raise ValueError(f"Vietnamese language=vi required at line {line}")
            key = text.casefold()
            if key in texts:
                raise ValueError("Duplicate text (normalized)")
            if group in groups and groups[group] != split:
                raise ValueError("Group leakage across splits")
            texts.add(key)
            groups[group] = split
            records.append({"text": text, "label": LABELS.index(label), "split": split})
    for split in SPLITS:
        if {r["label"] for r in records if r["split"] == split} != {0, 1}:
            raise ValueError(f"Both binary classes required in {split}")
    return records
