import csv
import pytest
from train import read_records


def rows():
    return [dict(text=f"Tuyển nhân viên tại Hà Nội {split} {label}", label=label,
                 split=split, language="vi", group_id=f"{split}-{label}")
            for split in ("train", "validation", "test") for label in ("SAFE", "SCAM")]


def write(path, data):
    with path.open('w') as handle:
        writer = csv.DictWriter(handle, fieldnames=list(data[0]))
        writer.writeheader()
        writer.writerows(data)


def test_valid_binary(tmp_path):
    path = tmp_path / 'fixture.csv'
    write(path, rows())
    assert [r['label'] for r in read_records(path)] == [0, 1] * 3


@pytest.mark.parametrize('field,value', [('label','SUSPICIOUS'), ('label','UNDETERMINED'),
    ('label','1'), ('language','en'), ('split','dev'), ('group_id',''), ('text','')])
def test_invalid(tmp_path, field, value):
    data = rows(); data[0][field] = value
    path = tmp_path / 'fixture.csv'; write(path, data)
    with pytest.raises(ValueError): read_records(path)


@pytest.mark.parametrize('kind', ['duplicate','group','coverage','schema','empty'])
def test_integrity(tmp_path, kind):
    data = rows()
    if kind == 'duplicate': data[2]['text'] = '  ' + data[0]['text'].upper() + ' '
    if kind == 'group': data[2]['group_id'] = data[0]['group_id']
    if kind == 'coverage': data.pop()
    if kind == 'schema':
        for row in data: del row['language']
    path = tmp_path / 'fixture.csv'; write(path, data)
    if kind == 'empty': path.write_text('text,label,split,language,group_id\n')
    with pytest.raises(ValueError): read_records(path)


def test_false_language_metadata(tmp_path):
    data = rows()
    data[0]['text'] = 'We are hiring software engineers with excellent communication skills and experience building web applications.'
    path = tmp_path / 'fixture.csv'; write(path,data)
    with pytest.raises(ValueError,match='Vietnamese'): read_records(path)
