"""
Reproducible Scikit-learn ML Pipeline for Requirement Sentence Classification.

Compares LogisticRegression and LinearSVC on TF-IDF features using stratified
train/test split, logs precision, recall, F1-score, accuracy, per-class metrics,
and confusion matrix, and serializes the winning model + evaluation report.
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC

from app.ml.dataset import PROTOTYPE_REQUIREMENT_DATASET

CLASSES = ["confirmed", "unclear", "missing", "conflict"]
MODEL_FILENAME = "requirement_classifier.joblib"
REPORT_FILENAME = "evaluation_report.json"


def normalize_ml_text(text: str) -> str:
    cleaned = re.sub(r"\s+", " ", (text or "").strip().lower())
    return cleaned


def _evaluate_candidate(name: str, pipe: Pipeline, X_test: list[str], y_test: list[str]) -> dict[str, Any]:
    y_pred = pipe.predict(X_test)
    acc = float(accuracy_score(y_test, y_pred))
    prec_macro, rec_macro, f1_macro, _ = precision_recall_fscore_support(
        y_test, y_pred, average="macro", zero_division=0
    )
    prec_w, rec_w, f1_w, _ = precision_recall_fscore_support(
        y_test, y_pred, average="weighted", zero_division=0
    )
    per_class = classification_report(
        y_test, y_pred, labels=CLASSES, output_dict=True, zero_division=0
    )
    cm = confusion_matrix(y_test, y_pred, labels=CLASSES).tolist()

    return {
        "model_name": name,
        "accuracy": round(acc, 4),
        "macro_precision": round(float(prec_macro), 4),
        "macro_recall": round(float(rec_macro), 4),
        "macro_f1": round(float(f1_macro), 4),
        "weighted_f1": round(float(f1_w), 4),
        "per_class": {
            cls: {
                "precision": round(float(per_class[cls]["precision"]), 4),
                "recall": round(float(per_class[cls]["recall"]), 4),
                "f1_score": round(float(per_class[cls]["f1-score"]), 4),
                "support": int(per_class[cls]["support"]),
            }
            for cls in CLASSES
            if cls in per_class
        },
        "confusion_matrix": {"labels": CLASSES, "matrix": cm},
    }


def train_and_evaluate(
    artifact_dir: str | Path,
    dataset: list[tuple[str, str]] | None = None,
    test_size: float = 0.2,
    random_state: int = 42,
) -> dict[str, Any]:
    """Train, compare LogisticRegression vs LinearSVC, and serialize the winner."""
    artifact_path = Path(artifact_dir)
    artifact_path.mkdir(parents=True, exist_ok=True)

    rows = dataset or PROTOTYPE_REQUIREMENT_DATASET
    texts = [normalize_ml_text(t) for t, _ in rows if t and t.strip()]
    labels = [lbl for t, lbl in rows if t and t.strip()]

    X_train, X_test, y_train, y_test = train_test_split(
        texts,
        labels,
        test_size=test_size,
        random_state=random_state,
        stratify=labels,
    )

    candidates = {
        "LogisticRegression": Pipeline(
            [
                ("tfidf", TfidfVectorizer(ngram_range=(1, 2), max_features=3000, sublinear_tf=True)),
                ("clf", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=random_state)),
            ]
        ),
        "LinearSVC": Pipeline(
            [
                ("tfidf", TfidfVectorizer(ngram_range=(1, 2), max_features=3000, sublinear_tf=True)),
                ("clf", LinearSVC(class_weight="balanced", random_state=random_state)),
            ]
        ),
    }

    evaluations: list[dict[str, Any]] = []
    fitted_models: dict[str, Pipeline] = {}

    for name, pipe in candidates.items():
        pipe.fit(X_train, y_train)
        fitted_models[name] = pipe
        evaluations.append(_evaluate_candidate(name, pipe, X_test, y_test))

    # Select winning model based on macro F1-score, then accuracy
    best_eval = max(evaluations, key=lambda e: (e["macro_f1"], e["accuracy"]))
    best_name = best_eval["model_name"]
    best_model = fitted_models[best_name]

    model_file = artifact_path / MODEL_FILENAME
    report_file = artifact_path / REPORT_FILENAME

    joblib.dump({"model": best_model, "model_name": best_name, "classes": CLASSES}, model_file)

    report = {
        "dataset_type": "prototype_curated_dataset",
        "dataset_size": len(texts),
        "train_size": len(X_train),
        "test_size": len(X_test),
        "classes": CLASSES,
        "selected_model": best_name,
        "selection_criterion": "highest_macro_f1_then_accuracy",
        "models_compared": evaluations,
    }
    report_file.write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


_MODEL_CACHE: dict[str, Any] = {}


def load_or_train_model(artifact_dir: str | Path) -> tuple[Pipeline, str]:
    artifact_path = Path(artifact_dir)
    cache_key = str(artifact_path.resolve())
    if cache_key in _MODEL_CACHE:
        return _MODEL_CACHE[cache_key]["model"], _MODEL_CACHE[cache_key]["model_name"]

    model_file = artifact_path / MODEL_FILENAME
    if not model_file.exists():
        train_and_evaluate(artifact_path)

    loaded = joblib.load(model_file)
    _MODEL_CACHE[cache_key] = loaded
    return loaded["model"], loaded["model_name"]


def get_evaluation_report(artifact_dir: str | Path) -> dict[str, Any]:
    artifact_path = Path(artifact_dir)
    report_file = artifact_path / REPORT_FILENAME
    if not report_file.exists():
        return train_and_evaluate(artifact_path)
    return json.loads(report_file.read_text(encoding="utf-8"))


def predict_sentence_class(text: str, artifact_dir: str | Path) -> dict[str, Any]:
    cleaned = normalize_ml_text(text)
    if not cleaned:
        return {
            "predicted_label": "unclear",
            "model_name": "none",
            "is_prototype_model": True,
            "score_note": "Empty input",
        }
    model, model_name = load_or_train_model(artifact_dir)
    pred = str(model.predict([cleaned])[0])

    # Extract relative margin/score transparently without misrepresenting uncalibrated margins
    clf = model.named_steps["clf"]
    result: dict[str, Any] = {
        "predicted_label": pred,
        "model_name": model_name,
        "is_prototype_model": True,
    }
    if hasattr(clf, "predict_proba"):
        probs = model.predict_proba([cleaned])[0]
        classes = list(clf.classes_)
        result["class_scores"] = {str(c): round(float(p), 3) for c, p in zip(classes, probs)}
        result["score_type"] = "prototype_softmax_score"
    elif hasattr(clf, "decision_function"):
        margins = model.decision_function([cleaned])[0]
        classes = list(clf.classes_)
        if np.ndim(margins) == 1:
            result["class_scores"] = {str(c): round(float(m), 3) for c, m in zip(classes, margins)}
        result["score_type"] = "linear_decision_margin"
    return result


def predict_sentence_batch(sentences: list[str], artifact_dir: str | Path) -> list[dict[str, Any]]:
    return [predict_sentence_class(s, artifact_dir) for s in sentences]
