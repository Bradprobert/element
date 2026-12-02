import numpy as np

from figma_ui_trainer.eval.accuracy import evaluate_predictions
from figma_ui_trainer.eval.llm_bench import compute_comparison


def test_accuracy_evaluate_predictions_perfect_and_partial():
    names = ("button", "text_label", "toggle")
    gt = {
        "img1": [
            (0, np.array([10.0, 10.0, 110.0, 50.0])),
            (2, np.array([200.0, 200.0, 244.0, 224.0])),
        ]
    }
    pred = {
        "img1": [
            (0, 0.95, np.array([11.0, 10.0, 109.0, 50.0])),
            (2, 0.91, np.array([200.0, 200.0, 244.0, 224.0])),
        ]
    }
    res = evaluate_predictions(gt, pred, names, iou_thresh=0.5)
    assert res["map50"] == 1.0
    assert res["per_class"]["button"]["ap50"] == 1.0
    assert res["per_class"]["toggle"]["recall"] == 1.0


def test_llm_comparison_calculates_savings_and_speedup():
    comp = compute_comparison(compact_tokens_p50=200.0, local_coreml_ms=15.0)
    sonnet = next(m for m in comp["models"] if m["id"] == "claude-sonnet-4")
    assert sonnet["raw_cost_per_1k_usd"] > sonnet["hybrid_cost_per_1k_usd"]
    assert sonnet["token_reduction_pct"] > 80.0
    assert sonnet["speedup_vs_coreml"] > 100.0
