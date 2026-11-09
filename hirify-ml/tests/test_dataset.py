import csv

import pytest

from train import read_records


def write_csv(path, rows):
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=["text", "label", "split"])
        writer.writeheader()
        writer.writerows(rows)


def test_split_validation_and_duplicate_prevention(tmp_path):
    path = tmp_path / "jobs.csv"
    records = [
        {"text": "Tin an toàn", "label": "SAFE", "split": "train"},
        {"text": "Tin nghi vấn", "label": "SUSPICIOUS", "split": "validation"},
        {"text": "Tin lừa đảo", "label": "SCAM", "split": "test"},
    ]
    write_csv(path, records)
    assert len(read_records(path)) == 3

    records[2]["text"] = "Tin an toàn"
    write_csv(path, records)
    with pytest.raises(ValueError, match="Duplicate text"):
        read_records(path)
