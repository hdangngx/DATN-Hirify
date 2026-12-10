"""Conservative, experimental Vietnamese text cues; no fraud verdict.

Rules operate on the whole stripped NFC-normalized text. They never use model
scores or source metadata. Return generic descriptions/counts, not raw text.
"""
import re
import unicodedata
from dataclasses import dataclass

RULE_VERSION = 'vi-text-rules-0.1.0'

@dataclass(frozen=True)
class Rule:
    code: str
    severity: str
    label: str
    review_guidance: str
    patterns: tuple[str, ...]

# Bound the gaps to words/spaces in the same phrase, never across punctuation.
APPLICANT = r'(?:(?:ứng viên|người lao động|bạn|nhân viên mới)\s+)?'
REQUIRE = r'(?:yêu cầu|bắt buộc|phải|cần)\s+' + APPLICANT + r'(?:phải\s+)?'
FEE = r'(?:phí|lệ phí)\s+(?:tuyển dụng|phỏng vấn|hồ sơ|giữ chỗ|nhận việc|đào tạo trước khi nhận việc)'
DEPOSIT = r'(?:đặt cọc|đóng cọc|nộp (?:tiền )?cọc|chuyển (?:tiền )?cọc|đóng tiền (?:ký quỹ|thế chân))'
SECRET = r'(?:mã\s+otp|otp|mã\s+xác thực|mật khẩu)'
PAY = r'(?:nạp tiền|chuyển tiền|đóng tiền|nộp tiền)'
TASK = r'(?:thực hiện|làm|nhận|mở khóa|mở khoá|hoàn thành)\s+(?:các\s+)?nhiệm vụ'
CHANNEL = r'(?:zalo|telegram|whatsapp|messenger)'
RULES = (
    Rule('R01', 'HIGH', 'Yêu cầu hoặc thu phí liên quan đến tuyển dụng',
         'Xác minh ai phải trả phí, mục đích và căn cứ thu phí.', (
             rf'\b(?:đóng|nộp|thu|trả|thanh toán)\s+{FEE}\b',
             rf'\b(?:{REQUIRE}){FEE}\b',
         )),
    Rule('R02', 'HIGH', 'Yêu cầu đặt cọc hoặc ký quỹ',
         'Kiểm tra người nhận tiền, mục đích đặt cọc và điều kiện nhận việc.', (
             rf'\b{REQUIRE}{DEPOSIT}\b',
             rf'\b{DEPOSIT}\s+(?:tiền\s+)?(?:trước khi (?:nhận việc|đi làm|phỏng vấn)|để (?:nhận việc|giữ chỗ|được tuyển))\b',
         )),
    Rule('R03', 'HIGH', 'Yêu cầu gửi thông tin xác thực nhạy cảm',
         'Kiểm tra yêu cầu chia sẻ OTP/mật khẩu; không yêu cầu ứng viên gửi bí mật xác thực.', (
             rf'\b(?:gửi|cung cấp|chia sẻ|đọc)\s+(?:cho (?:chúng tôi|hr)\s+)?{SECRET}\b',
         )),
    Rule('R04', 'HIGH', 'Nạp hoặc chuyển tiền để làm nhiệm vụ',
         'Kiểm tra mô hình nhiệm vụ, dòng tiền và lời hứa hoàn tiền.', (
             rf'\b{PAY}\s+(?:trước\s+)?(?:để|mới được|rồi mới)\s+{TASK}\b',
         )),
    Rule('R05', 'MEDIUM', 'Lời hứa việc nhẹ lương cao',
         'Kiểm tra mô tả công việc, mức lương và điều kiện hưởng lương.', (
             r'\bviệc\s+nhẹ\s*,?\s*lương\s+cao\b',
         )),
    Rule('R06', 'LOW', 'Chỉ liên hệ qua nền tảng nhắn tin',
         'Kiểm tra kênh liên hệ chính thức; dùng ứng dụng nhắn tin tự nó không phải dấu hiệu lừa đảo.', (
             rf'\b(?:chỉ|duy nhất)\s+(?:được\s+)?(?:liên hệ|trao đổi|ứng tuyển|nhắn tin|phỏng vấn)\s+(?:qua|trên|bằng)\s+{CHANNEL}\b',
         )),
)

# Suppress local, explicit denials, warnings and employer-paid phrases only.
# Do not suppress an entire sentence or document: an adversative clause can
# still contain a separate positive cue. This is not a full negation parser.
NEGATION_PREFIX = re.compile(
    r'\b(?:không|chưa|chẳng|chớ|đừng|cấm|tránh|tuyệt đối không|nghiêm cấm|khuyến cáo không)\s+'
    r'(?:(?:bao giờ|được|nên|cần|phải|yêu cầu|bắt buộc|đề nghị|nộp|trả)\s+)*'
    r'(?:(?:ứng viên|người lao động|bạn|nhân viên mới|ai)\s+)?'
    r'(?:(?:phải|cần)\s+)?'
    r'(?:(?:gửi|cung cấp|chia sẻ|đọc)\s+(?:hoặc|hay|và)\s+)?$', re.IGNORECASE)
FEE_PAID_BY_EMPLOYER = re.compile(
    r'\b(?:công ty|doanh nghiệp|nhà tuyển dụng)\s+(?:sẽ\s+)?(?:tự\s+|chịu trách nhiệm\s+)?$', re.IGNORECASE)


def analyze_rules(text: str) -> dict:
    normalized = unicodedata.normalize('NFC', text.strip()).casefold()
    matches = []
    for rule in RULES:
        spans = set()
        for pattern in rule.patterns:
            for m in re.finditer(pattern, normalized):
                prefix = normalized[max(0, m.start()-160):m.start()]
                if NEGATION_PREFIX.search(prefix):
                    continue
                # Do not treat employer paying a recruiting cost as applicant fees.
                if rule.code == 'R01' and re.match(r'(?:trả|thanh toán|đóng|nộp)\b', m.group()) and FEE_PAID_BY_EMPLOYER.search(prefix):
                    continue
                spans.add(m.span())
        # Consolidate overlapping patterns so one phrase is not double-counted.
        merged = []
        for start, end in sorted(spans):
            if merged and start < merged[-1][1]:
                merged[-1] = (merged[-1][0], max(end, merged[-1][1]))
            else:
                merged.append((start, end))
        if merged:
            matches.append({'rule_id': rule.code, 'severity': rule.severity,
                            'label': rule.label, 'review_guidance': rule.review_guidance,
                            'match_count': len(merged)})
    return {'rule_version': RULE_VERSION, 'scope': 'VI_TEXT_CUES_EXPERIMENTAL',
            'matched_rule_count': len(matches), 'matches': matches,
            'not_evaluated': ['R07_COMPANY_CONSISTENCY', 'R08_IMPERSONATION'],
            'note': 'Heuristic text cues only; context, quotation and negation may cause false alerts or misses. No match does not mean SAFE.'}


def review_priority(ml: dict, rules: dict) -> dict:
    matches = rules['matches']
    ml_flag = ml['review_signal'] == 'WINDOW_SIGNAL_FOR_REVIEW'
    reasons = [r['rule_id'] for r in matches]
    if ml_flag:
        reasons.append('ML_WINDOW_SIGNAL')
    if any(r['severity'] == 'HIGH' for r in matches):
        priority = 'HIGH'
    elif ml_flag or any(r['severity'] == 'MEDIUM' for r in matches):
        priority = 'ELEVATED'
    else:
        priority = 'STANDARD'
    return {'review_priority': priority, 'priority_reasons': reasons,
            'priority_policy_version': 'hybrid-queue-0.1.0',
            'manual_review_required': True, 'automated_action_allowed': False}
