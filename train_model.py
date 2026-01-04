import pandas as pd
from sklearn.linear_model import LinearRegression
import json
import os

# Load data
df = pd.read_csv("prices.csv")

# Ensure folder exists
os.makedirs("agrianalyticscode/models", exist_ok=True)

# Convert date to numeric
df["date"] = pd.to_datetime(df["date"])
df["day_num"] = df["date"].map(lambda x: x.toordinal())

# Train model for each crop + district
for crop in df["crop"].unique():
    for district in df["district"].unique():
        sub = df[(df["crop"] == crop) & (df["district"] == district)]
        if len(sub) < 5:
            continue

        X = sub[["day_num"]]
        y = sub["price"]

        model = LinearRegression()
        model.fit(X, y)

        model_json = {
            "crop": crop,
            "district": district,
            "coef": model.coef_.tolist(),
            "intercept": float(model.intercept_)
        }

        file_name = f"agrianalyticscode/models/{crop}_{district}.json"

        with open(file_name, "w") as f:
            json.dump(model_json, f, indent=2)

print("🎉 All ML models trained and saved successfully!")
