"""Fine-tune a pretrained Vietnamese Transformer on labelled job postings.
Input CSV: text,label,split,language,group_id where split is train / validation / test.
The test split is never used to select hyperparameters.
"""
import os
# This service is PyTorch-only; avoid unrelated TensorFlow/Flax imports.
os.environ["USE_TF"] = "0"
os.environ["USE_FLAX"] = "0"

import argparse
import json
from collections import Counter
from pathlib import Path

from app.preprocessing import MODEL_ID, MODEL_REVISION, PREPROCESSING_VERSION, encode_text, validate_config
from app.dataset import LABELS, read_records
from app.runtime import select_device


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", required=True, type=Path)
    parser.add_argument("--gold-reviewed", action="store_true", help="Confirm licensed, human-reviewed Vietnamese Gold Dataset")
    parser.add_argument("--device", choices=["cpu", "mps"], default="cpu")
    parser.add_argument("--gradient-accumulation", type=int, default=8)
    parser.add_argument("--output", default="models/job-moderation-phobert")
    parser.add_argument("--epochs", type=float, default=3.0)
    parser.add_argument("--batch-size", type=int, default=1)
    args = parser.parse_args()

    if args.batch_size < 1 or args.gradient_accumulation < 1 or args.epochs <= 0:
        parser.error("Batch size, accumulation and epochs must be positive")
    if not args.gold_reviewed:
        parser.error("Official training requires a reviewed Vietnamese Gold Dataset")
    records = read_records(args.data)
    device = select_device(args.device)
    print(f"Training device: {device}")
    import numpy as np
    from datasets import Dataset
    from sklearn.metrics import classification_report, confusion_matrix, f1_score
    from transformers import (
        AutoModelForSequenceClassification, AutoTokenizer,
        DataCollatorWithPadding, Trainer, TrainingArguments, set_seed,
    )

    set_seed(42)
    label2id = {label: idx for idx, label in enumerate(LABELS)}
    id2label = {idx: label for idx, label in enumerate(LABELS)}
    tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, revision=MODEL_REVISION, use_fast=False)

    def make_dataset(split):
        return Dataset.from_list([
            {**encode_text(r["text"], tokenizer), "labels": r["label"]}
            for r in records if r["split"] == split
        ])

    train_ds = make_dataset("train")
    val_ds = make_dataset("validation")
    test_ds = make_dataset("test")

    model = AutoModelForSequenceClassification.from_pretrained(
        MODEL_ID, revision=MODEL_REVISION, num_labels=len(LABELS), id2label=id2label, label2id=label2id
    )

    validate_config(model.config)
    out = Path(args.output)
    training_args = TrainingArguments(
        output_dir=str(out),
        use_cpu=args.device == "cpu",
        gradient_accumulation_steps=args.gradient_accumulation,
        gradient_checkpointing=True,
        dataloader_pin_memory=False,
        fp16=False,
        bf16=False,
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

    if trainer.args.device.type != args.device:
        raise RuntimeError(f"Trainer selected unexpected device: {trainer.args.device}")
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
            "training_model": MODEL_ID,
        }, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    (out / "readiness.json").write_text(json.dumps({
        "preprocessing": PREPROCESSING_VERSION, "evaluated": False,
        "base_model": MODEL_ID, "revision": MODEL_REVISION,
        "note": "Held-out metrics require human review and threshold validation before serving"
    }, indent=2))
    trainer.save_model(str(out))
    tokenizer.save_pretrained(str(out))
    print(f"Saved local fine-tuned model and evaluation to {out}")


if __name__ == "__main__":
    main()