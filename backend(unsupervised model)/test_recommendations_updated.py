
import pandas as pd
from unsupervised_rec import get_recommendations_dynamic
import json
import re

def format_price_per_hour(price, duration):
    return (price / duration) * 60  # Convertir a precio por hora

def test_recommendation_system():
    # Load the canonical backend tasks JSON instead of parsing a TypeScript file
    with open("tasks.json", "r", encoding="utf-8") as f:
        tasks_data = json.load(f)
    tasks_df = pd.DataFrame(tasks_data)
    tasks_df = tasks_df.rename(columns={
        "numId": "Task",
        "numQuestions": "num_questions"
    })

    all_tasks = tasks_df.to_dict(orient="records")

    # Build a DataFrame for available tasks (simulate frontend payload)
    tasks_df = pd.DataFrame(tasks_data)
    tasks_df = tasks_df.rename(columns={
        "numId": "Task",
        "numQuestions": "num_questions"
    })

    # Use a subset of tasks as the available payload for the test
    tasks_payload = tasks_df.head(20).to_dict(orient="records")

    result = get_recommendations_dynamic(
        chosen_tasks=[18, 24],
        tasks_payload=pd.DataFrame(tasks_payload),
        choice_sequences=None
    )

    print("\n=== Tareas Recomendadas (justas) ===")
    for rec in result["recommended"]:
        price_per_hour = format_price_per_hour(rec['price'], rec['duration'])
        print(f"Task {rec['task']}: ${rec['price']:.2f} por {rec['duration']}min (${price_per_hour:.2f}/hora) - Score: {rec['score']:.2f} - Tema: {rec['topic']}")

    print("\n=== Tareas Bloqueadas (injustas) ===")
    for rec in result["blocked"]:
        price_per_hour = format_price_per_hour(rec['price'], rec['duration'])
        print(f"Task {rec['task']}: ${rec['price']:.2f} por {rec['duration']}min (${price_per_hour:.2f}/hora) - Razón: Precio por hora bajo")


if __name__ == "__main__":
    test_recommendation_system()
