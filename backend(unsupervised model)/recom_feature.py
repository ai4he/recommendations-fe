import pandas as pd

from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np


def top_contributing_feature(user_vec, task_vec, feature_names):
    u = user_vec / np.linalg.norm(user_vec)
    t = task_vec / np.linalg.norm(task_vec)
    contribs = u * t
    top_idx = np.argmax(contribs)
    return feature_names[top_idx], contribs[top_idx]

def get_recommendations_with_top_feat_dynamic(
    chosen_tasks: list[int],
    tasks_payload: list[dict],
    choice_sequences=None, # no training 
    task_df=list[dict], # all tasks data for reference
) -> dict:
    """
    Generate ranked lists of task recommendations, separating fair and unfair tasks.
    
    Args:
        chosen_tasks: List of task IDs the user has completed
        tasks_payload: List of dicts with task details
        choice_sequences: List of (prev_tasks, next_task) for training
        
    Returns:
        A dictionary with:
        - 'recommended': List of recommended fair tasks
        - 'blocked': List of unfair tasks
        - 'all_fair_tasks': All fair tasks (for reference)
        - 'all_unfair_tasks': All unfair tasks (for reference)
    """
    # 1. Build DataFrame dynamically from tasks_payload
    avail_tasks = pd.DataFrame(tasks_payload)
    all_tasks_df = pd.DataFrame(task_df)
    
    # 2. Preprocessing
    numeric_features = ["price", "duration"]
    categorical_features = ["type","topic"]

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), numeric_features),
            ("cat", OneHotEncoder(), categorical_features),
        ]
    )

    X_all = preprocessor.fit_transform(all_tasks_df)
    X_all = X_all.toarray() if not isinstance(X_all, np.ndarray) else X_all

    X_avail = preprocessor.transform(avail_tasks)
    X_avail = X_avail.toarray() if not isinstance(X_avail, np.ndarray) else X_avail


    if chosen_tasks:
        chosen_idx = all_tasks_df[all_tasks_df["Task"].isin(chosen_tasks)].index
        chosen_avg = X_all[chosen_idx].mean(axis=0).reshape(1, -1) 
        similarities = cosine_similarity(chosen_avg, X_avail).flatten()
    else:
        similarities = None
    
    feature_names = preprocessor.get_feature_names_out()

    def create_task_dict(row, idx):
        task_dict = {
            "task": int(row["Task"]),
            "skill": int(row["Skill"]),
            "length": int(row["Length"]),
            "price": float(row["price"]),
            "price_per_hour": (float(row["price"]) / float(row["duration"])) * 60,
            "num_questions": int(row["num_questions"]),
            "duration": int(row["duration"]),
            "topic": row["topic"],
            "type": row["type"]
        }

        if similarities is not None:
            task_vec = X_avail[idx].flatten()
            top_feat, feat_score = top_contributing_feature(chosen_avg.flatten(), task_vec, feature_names)
            task_dict["model_score"] = float(similarities[idx])
            # Expose a top-level `score` field expected by the frontend
            task_dict["score"] = float(similarities[idx])
            task_dict["top_feature"] = top_feat
        else:
            task_dict["model_score"] = 0.0
            task_dict["score"] = 0.0
            task_dict["top_feature"] = None
        return task_dict


    # 4. Build list of candidate tasks (exclude already chosen)
    candidate_tasks = []
    for idx, row in avail_tasks.iterrows():
        task_id = int(row["Task"])
        if task_id in chosen_tasks:
            continue

        task_dict = create_task_dict(row, idx)
        candidate_tasks.append(task_dict)

    # 5. Sort candidates by the model similarity score (model_score)
    # If similarities were not computed (no chosen tasks), model_score will be 0.0
    recommended_tasks = sorted(candidate_tasks, key=lambda x: x.get("model_score", 0.0), reverse=True)

    # Return only model-based recommendations. No fair/unfair separation, no additional scoring.
    return {
        "recommended": recommended_tasks
    }

