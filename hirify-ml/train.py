"""Fine-tune a pretrained Vietnamese Transformer on labelled job postings.
Input CSV: text,label,split where split is train / validation / test.
The test split is never used to select hyperparameters.
"""
import argparse
import csv
import json
from collections import Counter
from pathlib import Path

# MỤC 4.1 & 4.2: Tích hợp MAX_TOKENS = 512 và Smart Text Slicing từ classifier
from app.classifier import MAX_TOKENS, smart_slice_text

LABELS = ["SAFE", "SUSPICIOUS", "SCAM"]


def read_records(path: Path):
    records = []
    with path.open(encoding="utf-8-sig", newline="") as handle:
        for number, row in enumerate(csv.DictReader(handle), start=2):
            if not {"text", "label", "split"}.issubset(row):
                raise ValueError("Expected CSV columns text,label,split")
            text = (row.get("text") or "").strip()
            label = (row.get("label") or "").strip().upper()
            split = (row.get("split") or "").strip().lower()
            if not text or label not in LABELS or split not in {"train", "validation", "test"}:
                raise ValueError(f"Invalid training record at CSV line {number}")
            records.append({"text": text, "label": LABELS.index(label), "split": split})

    if not records or not all(any(r["split"] == split for r in records) for split in ("train", "validation", "test")):
        raise ValueError("train, validation and test splits must all contain data")

    if len(set(r["text"] for r in records)) != len(records):
        raise ValueError("Duplicate text across splits: remove leakage before training")

    return records


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", required=True, type=Path)
    parser.add_argument("--model", default="vinai/phobert-base-v2")
    parser.add_argument("--output", default="models/job-moderation-phobert")
    parser.add_argument("--epochs", type=float, default=3.0)
    parser.add_argument("--batch-size", type=int, default=8)
    args = parser.parse_args()

    import numpy as np
    from datasets import Dataset
    from sklearn.metrics import classification_report, confusion_matrix, f1_score, precision_recall_fscore_support
    from transformers import (
        AutoModelForSequenceClassification, AutoTokenizer,
        DataCollatorWithPadding, Trainer, TrainingArguments,
    )

    records = read_records(args.data)
    label2id = {label: idx for idx, label in enumerate(LABELS)}
    id2label = {idx: label for idx, label in enumerate(LABELS)}
    tokenizer = AutoTokenizer.from_pretrained(args.model, use_fast=False)

    def make_dataset(split):
        # MỤC 4.2: Cắt lát thông minh bảo toàn bẫy scam ở đuôi văn bản trước khi tokenize
        data = [
            {"text": smart_slice_text(r["text"]), "labels": r["label"]}
            for r in records
            if r["split"] == split
        ]
        ds = Dataset.from_list(data)
        # MỤC 4.1: Đồng bộ max_length=MAX_TOKENS (512 token)
        return ds.map(
            lambda batch: tokenizer(batch["text"], truncation=True, max_length=MAX_TOKENS),
            batched=True,
            remove_columns=["text"],
        )

    train_ds = make_dataset("train")
    val_ds = make_dataset("validation")
    test_ds = make_dataset("test")

    model = AutoModelForSequenceClassification.from_pretrained(
        args.model, num_labels=len(LABELS), id2label=id2label, label2id=label2id
    )

    out = Path(args.output)
    training_args = TrainingArguments(
        output_dir=str(out),
        num_train_epochs=args.epochs,
        per_device_train_batch_size=args.batch_size,
        per_device_eval_batch_size=args.batch_size,
        eval_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="eval_macro_f1",
        greater_is_better=True,
        report_to="none",
        seed=42,
    )

    def compute_metrics(pred):
        prediction = np.argmax(pred.predictions, axis=1)
        return {"macro_f1": float(f1_score(pred.label_ids, prediction, average="macro", zero_division=0))}

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=train_ds,
        eval_dataset=val_ds,
        tokenizer=tokenizer,
        data_collator=DataCollatorWithPadding(tokenizer),
        compute_metrics=compute_metrics,
    )

    trainer.train()

    predictions = trainer.predict(test_ds)
    predicted = np.argmax(predictions.predictions, axis=1)
    report = classification_report(
        predictions.label_ids, predicted, labels=list(range(len(LABELS))),
        target_names=LABELS, output_dict=True, zero_division=0
    )

    out.mkdir(parents=True, exist_ok=True)
    (out / "evaluation.json").write_text(
        json.dumps({
            "macro_f1": report["macro avg"]["f1-score"],
            "classification_report": report,
            "confusion_matrix": confusion_matrix(
                predictions.label_ids, predicted,
                labels=list(range(len(LABELS)))
            ).tolist(),
            "counts": dict(Counter(r["split"] for r in records)),
            "training_model": args.model,
        }, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    trainer.save_model(str(out))
    tokenizer.save_pretrained(str(out))
    print(f"Saved local fine-tuned model and evaluation to {out}")


if __name__ == "__main__":
    main()