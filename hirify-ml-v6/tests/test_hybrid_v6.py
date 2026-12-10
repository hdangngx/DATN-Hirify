import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import risk_rules
from model_core import MAX_LENGTH, OVERLAP, make_windows


class FakeTokenizer:
    def encode(self, text, add_special_tokens=False, truncation=False, verbose=False):
        return [i + 10 for i, _ in enumerate(text.split())]

    def num_special_tokens_to_add(self, pair=False):
        return 2

    def build_inputs_with_special_tokens(self, ids):
        return [0] + list(ids) + [2]


def test_rule_version_and_constants():
    assert risk_rules.RULE_VERSION == "vi-text-rules-0.1.0"
    assert MAX_LENGTH == 512
    assert OVERLAP == 128


def test_rules_detect_high_risk_cues_and_respect_negation():
    risky = risk_rules.analyze_rules(
        "Ứng viên bắt buộc đặt cọc tiền giữ chỗ trước khi nhận việc."
    )
    assert risky["matched_rule_count"] == 1
    assert risky["matches"][0]["rule_id"] == "R02"
    assert risky["matches"][0]["severity"] == "HIGH"

    safe_notice = risk_rules.analyze_rules(
        "Công ty tuyệt đối không yêu cầu ứng viên đặt cọc dưới mọi hình thức."
    )
    assert safe_notice["matched_rule_count"] == 0


def test_make_windows_covers_full_content_with_overlap():
    tokenizer = FakeTokenizer()
    text = " ".join(f"w{i}" for i in range(600))
    windows = make_windows(text, tokenizer)
    assert len(windows) == 2
    assert len(windows[0]) == MAX_LENGTH
    # Second window starts at 510 - 128 = 382 and reaches token 600 -> 218 content + 2 special tokens
    assert len(windows[1]) == (600 - (510 - OVERLAP)) + 2
