from types import SimpleNamespace
import json
import pytest
from app import classifier as c
from app import preprocessing as p
from app.runtime import select_device


class Tokenizer:
    def encode(self, text, **kwargs): return text.split()
    def num_special_tokens_to_add(self, **kwargs): return 2
    def prepare_for_model(self, ids, **kwargs):
        return {'input_ids': ['<s>', *ids, '</s>'], 'attention_mask': [1] * (len(ids)+2)}


@pytest.mark.parametrize('length', [1, 20, 254, 255, 2000])
def test_budget(monkeypatch, length):
    monkeypatch.setattr(p, 'segmenter', lambda: lambda text, **kw: text)
    result = p.encode_text(' '.join(['việc'] * length), Tokenizer())
    assert len(result['input_ids']) == min(length + 2, 256)


def test_risk_middle_tail(monkeypatch):
    monkeypatch.setattr(p, 'segmenter', lambda: lambda text, **kw: text)
    text = 'tiêu đề ' + 'việc ' * 400 + 'đặt cọc ' + 'việc ' * 400 + 'telegram cuối'
    ids = p.encode_text(text, Tokenizer())['input_ids']
    assert all(word in ids for word in ['tiêu','đặt','cọc','telegram','cuối'])


def test_empty():
    with pytest.raises(ValueError): p.preprocess(' \n ')


def test_real_segmentation():
    assert 'nhân_viên' in p.preprocess('Tuyển nhân viên tại Hà Nội')
    assert p.preprocess('Tuyển  nhân viên') == p.preprocess('Tuyển nhân viên')


def test_dependency_failure(monkeypatch):
    def broken(): raise ImportError('fixture')
    monkeypatch.setattr(p, 'segmenter', broken)
    with pytest.raises(p.PreprocessingError): p.preprocess('Tuyển nhân viên')


@pytest.mark.parametrize('risk,label', [(0,'SAFE'),(.3499,'SAFE'),(.35,'SUSPICIOUS'),(.7499,'SUSPICIOUS'),(.75,'SCAM'),(1,'SCAM')])
def test_thresholds(risk,label):
    result = c.risk_decision(risk,.35,.75)
    assert result['label'] == label
    assert sum(result['scores'].values()) == pytest.approx(1)


@pytest.mark.parametrize('risk,low,high', [(float('nan'),.3,.7),(.5,.8,.2),(.5,0,.7),(.5,.3,1),(2,.3,.7)])
def test_bad_thresholds(risk,low,high):
    with pytest.raises(ValueError): c.risk_decision(risk,low,high)


def test_config():
    assert p.validate_config(SimpleNamespace(model_type='roberta',max_position_embeddings=258,pad_token_id=1)) == 256
    with pytest.raises(ValueError): p.validate_config(SimpleNamespace(model_type='roberta',max_position_embeddings=256,pad_token_id=1))


def test_local_load_gate(tmp_path,monkeypatch):
    c.load_classifier.cache_clear()
    monkeypatch.setenv('HIRIFY_ML_MODEL_DIR',str(tmp_path))
    (tmp_path/'readiness.json').write_text(json.dumps({'evaluated':False}))
    with pytest.raises(c.ModelNotReady): c.load_classifier()


def test_device():
    assert select_device('cpu').type == 'cpu'
    with pytest.raises(ValueError): select_device('cuda')


def test_inference_failure_falls_back(monkeypatch):
    from fastapi.testclient import TestClient
    from app.main import app
    monkeypatch.setenv('HIRIFY_ML_API_KEY','test')
    monkeypatch.setattr(c,'load_classifier',lambda: (Tokenizer(),SimpleNamespace(), 'fixture'))
    monkeypatch.setattr(c,'encode_text',lambda *args: (_ for _ in ()).throw(p.PreprocessingError('fixture')))
    response=TestClient(app).post('/v1/moderation/jobs',headers={'x-api-key':'test'},json={'text':'Tuyển nhân viên'})
    assert response.status_code == 503


def test_threshold_environment(monkeypatch):
    monkeypatch.setenv('HIRIFY_ML_SAFE_THRESHOLD','.2')
    monkeypatch.setenv('HIRIFY_ML_SCAM_THRESHOLD','.6')
    assert c.risk_decision(.65)['label'] == 'SCAM'


def test_training_inference_share_encoder():
    import train
    assert train.encode_text is c.encode_text is p.encode_text


def test_unavailable_mps(monkeypatch):
    import torch
    monkeypatch.setattr(torch.backends.mps, 'is_available', lambda: False)
    with pytest.raises(RuntimeError,match='MPS requested'): select_device('mps')


def test_training_requires_gold(monkeypatch):
    import train
    monkeypatch.setattr('sys.argv',['train.py','--data','missing-research.csv'])
    with pytest.raises(SystemExit) as exc: train.main()
    assert exc.value.code == 2
