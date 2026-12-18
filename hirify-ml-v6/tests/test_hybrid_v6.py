import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient

import app as ml_app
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
    assert ml_app.THRESHOLD == 0.03
    assert MAX_LENGTH == 512
    assert OVERLAP == 128


def test_all_rules_r01_through_r06_detect_expected_cues():
    samples = {
        "R01": ("Ứng viên phải đóng phí tuyển dụng trước khi phỏng vấn.", "HIGH"),
        "R02": ("Ứng viên bắt buộc đặt cọc tiền giữ chỗ trước khi nhận việc.", "HIGH"),
        "R03": ("Vui lòng gửi mã OTP để xác thực hồ sơ.", "HIGH"),
        "R04": ("Cần nạp tiền trước để thực hiện nhiệm vụ mỗi ngày.", "HIGH"),
        "R05": ("Tuyển gấp việc nhẹ lương cao không cần bằng cấp.", "MEDIUM"),
        "R06": ("Chỉ liên hệ qua Zalo để nhận lịch làm việc.", "LOW"),
    }
    for expected_id, (text, expected_severity) in samples.items():
        result = risk_rules.analyze_rules(text)
        hits = {m["rule_id"]: m["severity"] for m in result["matches"]}
        assert expected_id in hits, f"Expected {expected_id} in {hits}"
        assert hits[expected_id] == expected_severity


def test_rules_respect_negation_and_employer_paid_fees():
    negated = risk_rules.analyze_rules(
        "Công ty tuyệt đối không yêu cầu ứng viên đặt cọc dưới mọi hình thức."
    )
    assert negated["matched_rule_count"] == 0

    employer_paid = risk_rules.analyze_rules(
        "Doanh nghiệp sẽ tự thanh toán phí tuyển dụng cho ứng viên trúng tuyển."
    )
    assert employer_paid["matched_rule_count"] == 0


def test_make_windows_covers_full_content_with_overlap():
    tokenizer = FakeTokenizer()
    text = " ".join(f"w{i}" for i in range(950))
    windows = make_windows(text, tokenizer)
    assert len(windows) == 3
    assert len(windows[0]) == MAX_LENGTH
    assert len(windows[1]) == MAX_LENGTH
    # Reconstruct covered content tokens (stripping special tokens 0 and 2)
    covered_tokens = []
    for idx, win in enumerate(windows):
        content = win[1:-1]
        if idx == 0:
            covered_tokens.extend(content)
        else:
            covered_tokens.extend(content[OVERLAP:])
    assert len(covered_tokens) == 950
    assert covered_tokens[-1] == 950 + 9


def test_missing_weights_returns_503_health_and_analyze(tmp_path):
    err = ml_app.validate_model_dir(tmp_path)
    assert err is not None
    assert "best_model.pt" in err

    client = TestClient(ml_app.app)
    orig_model, orig_tok, orig_err = ml_app.model, ml_app.tokenizer, ml_app.load_error
    try:
        ml_app.model = None
        ml_app.tokenizer = None
        ml_app.load_error = err

        h = client.get("/health")
        assert h.status_code == 503
        assert h.json()["status"] == "unavailable"

        a = client.post("/v6/analyze", json={"text": "Tuyển kỹ sư Java"})
        assert a.status_code == 503
    finally:
        ml_app.model = orig_model
        ml_app.tokenizer = orig_tok
        ml_app.load_error = orig_err
