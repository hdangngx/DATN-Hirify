# Hybrid V6 Pretrained Model Weights (Not Committed to Git)

Thư mục này là vị trí mount mặc định cho trọng số mô hình **Hybrid V6 (`XLM-R Adapted Full-text`)** khi triển khai bằng Docker Compose. Trọng số mô hình (`*.pt`, `sentencepiece.bpe.model`, v.v.) bị loại khỏi Git thông qua `.gitignore`.

## Cấu trúc tệp bắt buộc

Đặt toàn bộ thư mục checkpoint đã huấn luyện vào:

```text
hirify-ml-v6/models/hirify_emscad_virecax_fulltext/full/
├── best_model.pt
├── encoder_config/
│   └── config.json
└── tokenizer/
    ├── sentencepiece.bpe.model
    ├── special_tokens_map.json
    ├── tokenizer.json
    └── tokenizer_config.json
```

## Hai cách cung cấp trọng số khi chạy Docker

1. **Đặt vào thư mục mặc định trên:** Không cần cấu hình thêm trong `.env`.
2. **Mount từ thư mục có sẵn bên ngoài repo:** Đặt biến `HIRIFY_ML_V6_MODEL_HOST_PATH` trong tệp `.env` ở thư mục gốc dự án trỏ thẳng tới thư mục `.../hirify_emscad_virecax_fulltext/full` (mount read-only `:ro`, không cần sao chép trùng lặp).
