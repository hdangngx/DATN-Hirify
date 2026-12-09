from pathlib import Path

import torch
from torch import nn
from transformers import AutoConfig, AutoModel

MAX_LENGTH = 512
OVERLAP = 128


class FullTextClassifier(nn.Module):
    def __init__(self, path: Path):
        super().__init__()

        config = AutoConfig.from_pretrained(
            path / "encoder_config",
            local_files_only=True,
        )

        self.encoder = AutoModel.from_config(config)

        hidden = config.hidden_size

        self.attention = nn.Sequential(
            nn.Linear(hidden, 128),
            nn.Tanh(),
            nn.Linear(128, 1),
        )

        self.classifier = nn.Sequential(
            nn.Dropout(0.1),
            nn.Linear(hidden, 2),
        )

    def forward(self, windows, tokenizer):
        target_device = next(self.parameters()).device
        vectors = []

        for ids in windows:
            inputs = tokenizer.pad(
                [{
                    "input_ids": ids,
                    "attention_mask": [1] * len(ids),
                }],
                padding="max_length",
                max_length=MAX_LENGTH,
                return_tensors="pt",
            )

            inputs = {
                k: v.to(target_device)
                for k, v in inputs.items()
            }

            hidden = self.encoder(
                **inputs
            ).last_hidden_state[:, 0, :]

            vectors.append(hidden)

        vectors = torch.cat(vectors, dim=0)

        attention = torch.softmax(
            self.attention(vectors).squeeze(-1),
            dim=0,
        )

        pooled = (
            vectors * attention.unsqueeze(-1)
        ).sum(dim=0, keepdim=True)

        return self.classifier(pooled)


def make_windows(text: str, tokenizer):
    ids = tokenizer.encode(
        text.strip(),
        add_special_tokens=False,
        truncation=False,
        verbose=False,
    )

    capacity = MAX_LENGTH - tokenizer.num_special_tokens_to_add(False)

    assert ids

    windows = []
    start = 0

    while start < len(ids):
        end = min(start + capacity, len(ids))

        windows.append(
            tokenizer.build_inputs_with_special_tokens(
                ids[start:end]
            )
        )

        if end == len(ids):
            break

        start = end - OVERLAP

    assert end == len(ids)

    return windows
