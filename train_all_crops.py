# train_all_crops.py — trains ML model for ALL crops in CSV files
import pandas as pd
from sklearn.linear_model import LinearRegression
import json
import os
from glob import glob

# Folder where models will be saved
OUT_DIR = "models"
os.makedirs(OUT_DIR, exist_ok=True)

# Read all *_prices.csv automatically
csv_files = glob("*_prices.csv")

if not csv_files:
    print("❌ No CSV files found!")
    exit()

print(f"Found {len(csv_files)} crop CSV files.\n")

def train_one_crop(csv_path):
    crop_name = csv_path.replace("_prices.csv", "").capitalize()
    print(f"🌾 Training models for crop: {crop_name}")

    df = pd.read_csv(csv_path)
    df['date'] = pd.to_datetime(df['date'], errors='coerce')
    df = df.dropna(subset=['date', 'district', 'price'])
    df['day_num'] = (df['date'] - pd.Timestamp("1970-01-01")).dt.days

    groups = df.groupby("district")
    count = 0

    for district, g in groups:
        if len(g) < 5:
            print(f"  ⚠️ Skipping {district} (only {len(g)} rows)")
            continue

        X = g[['day_num']].values
        y = g['price'].values

        model = LinearRegression().fit(X, y)

        output = {
            "crop": crop_name,
            "district": district,
            "coef": model.coef_.tolist(),
            "intercept": float(model.intercept_),
            "rows": len(g)
        }

        fname = f"{OUT_DIR}/{crop_name}_{district.replace(' ', '_')}.json"
        with open(fname, "w") as f:
            json.dump(output, f, indent=2)
        count += 1

    print(f"✅ Saved {count} ML models for {crop_name}\n")
    return count


total_models = 0
for csv in csv_files:
    total_models += train_one_crop(csv)

print("🎉 ALL ML MODELS TRAINED SUCCESSFULLY!")
print(f"Total models created: {total_models}")
print(f"Files saved to folder: {OUT_DIR}/")