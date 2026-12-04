"""Synthetic technical smoke only; no pretrained weights or quality metrics."""
import os
# This service is PyTorch-only; avoid unrelated TensorFlow/Flax imports.
os.environ["USE_TF"] = "0"
os.environ["USE_FLAX"] = "0"

import argparse
import json
import tempfile
import time
from pathlib import Path
import torch
from transformers import AutoConfig, AutoTokenizer, RobertaForSequenceClassification
from app.preprocessing import MODEL_ID, MODEL_REVISION, PREPROCESSING_VERSION, encode_text, validate_config
from app.runtime import select_device


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--device', choices=['cpu','mps'], required=True)
    parser.add_argument('--trainer-step', action='store_true', help='One synthetic optimizer step only')
    args = parser.parse_args()
    device = select_device(args.device)
    config = AutoConfig.from_pretrained(MODEL_ID, revision=MODEL_REVISION)
    tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, revision=MODEL_REVISION, use_fast=False)
    capacity = validate_config(config)
    # Keep real vocabulary, positions and tokenizer; reduce architecture for a fixture.
    config.hidden_size = 48
    config.intermediate_size = 64
    config.num_attention_heads = 4
    config.num_hidden_layers = 1
    config.num_labels = 2
    config.id2label = {0:'SAFE',1:'SCAM'}
    config.label2id = {'SAFE':0,'SCAM':1}
    torch.manual_seed(42)
    model = RobertaForSequenceClassification(config).to(device)
    texts = ['Tuyển nhân viên kế toán tại Hà Nội.', 'Mô tả công việc. ' * 500 + 'Yêu cầu đặt cọc qua Telegram.']
    encoded = [encode_text(text,tokenizer) for text in texts]
    batch = tokenizer.pad(encoded,padding=True,return_tensors='pt')
    batch = {key:value.to(device) for key,value in batch.items()}
    started = time.perf_counter()
    loss = model(**batch,labels=torch.tensor([0,1],device=device)).loss
    loss.backward()
    assert torch.isfinite(loss)
    assert all(torch.isfinite(p.grad).all() for p in model.parameters() if p.grad is not None)
    if device.type == 'mps': torch.mps.synchronize()
    result = dict(device=str(device),torch=torch.__version__,capacity=capacity,
                  lengths=[len(e['input_ids']) for e in encoded],seconds=time.perf_counter()-started,
                  synthetic_loss=float(loss.detach().cpu()),fixture_only=True)
    if device.type == 'mps':
        result['mps_allocated_bytes'] = torch.mps.current_allocated_memory()
        result['mps_driver_bytes'] = torch.mps.driver_allocated_memory()
    # Round-trip the actual local loading path, only in a temporary synthetic artifact.
    from app.classifier import load_classifier, classify_text, ModelNotReady
    with tempfile.TemporaryDirectory() as directory:
        model.cpu().save_pretrained(directory)
        tokenizer.save_pretrained(directory)
        metadata = Path(directory)/'readiness.json'
        metadata.write_text(json.dumps({'preprocessing':PREPROCESSING_VERSION,'evaluated':True}))
        os.environ['HIRIFY_ML_MODEL_DIR'] = directory
        os.environ['HIRIFY_ML_DEVICE'] = args.device
        load_classifier.cache_clear()
        prediction = classify_text(texts[0])
        assert set(prediction['scores']) == {'SAFE','SUSPICIOUS','SCAM'}
        result['local_roundtrip'] = 'PASS (synthetic, temporary only)'
        model.config.id2label = {0:'SCAM',1:'SAFE'}
        model.save_pretrained(directory)
        load_classifier.cache_clear()
        try: load_classifier()
        except ModelNotReady: result['reversed_labels_rejected'] = True
        else: raise AssertionError('Reversed labels accepted')
        load_classifier.cache_clear()
    if args.trainer_step:
        from datasets import Dataset
        from transformers import Trainer, TrainingArguments, DataCollatorWithPadding
        with tempfile.TemporaryDirectory() as output:
            training_args = TrainingArguments(
                output_dir=output, use_cpu=args.device == 'cpu', max_steps=1,
                per_device_train_batch_size=1, gradient_accumulation_steps=2,
                gradient_checkpointing=True, dataloader_pin_memory=False,
                save_strategy='no', report_to='none', disable_tqdm=True,
                fp16=False, bf16=False)
            trainer = Trainer(model=RobertaForSequenceClassification(config), args=training_args,
                              train_dataset=Dataset.from_list([
                                  {**item, 'labels': i} for i,item in enumerate(encoded)]),
                              data_collator=DataCollatorWithPadding(tokenizer))
            assert trainer.args.device.type == args.device
            trainer.train()
            result['synthetic_trainer_step'] = 'PASS'
    print(json.dumps(result,indent=2))


if __name__ == '__main__': main()
