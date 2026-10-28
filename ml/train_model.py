"""
===================================================================
SmartTraffic AI - Model Training Pipeline
Trains ensemble Machine Learning models for Traffic Volume,
Average Speed, and Congestion Classification.
===================================================================
"""

import os
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor, RandomForestClassifier, GradientBoostingRegressor
from sklearn.metrics import r2_score, mean_absolute_error, root_mean_squared_error, accuracy_score

from ml.dataset_generator import generate_traffic_dataset

def train_and_export_models(data_path: str = "ml/data/traffic_data.csv", models_dir: str = "ml/models") -> dict:
    """
    Trains regression and classification models on urban traffic data
    and persists serialized model pipelines to disk.
    """
    os.makedirs(models_dir, exist_ok=True)

    # 1. Ensure dataset exists
    if not os.path.exists(data_path):
        print(f"Dataset not found at {data_path}. Generating new dataset...")
        generate_traffic_dataset(num_samples=6000, output_path=data_path)

    print(f"Loading traffic dataset from {data_path}...")
    df = pd.read_csv(data_path)

    # 2. Define Features & Targets
    feature_cols_cat = ["city", "road_type", "day_type", "weather"]
    feature_cols_num = ["hour", "day_of_week", "temperature_c", "lanes"]
    all_feature_cols = feature_cols_cat + feature_cols_num

    X = df[all_feature_cols]
    y_volume = df["vehicle_volume"]
    y_speed = df["average_speed"]
    y_congestion = df["congestion_level"]

    # 3. Train-Test Split (80/20)
    X_train, X_test, y_vol_train, y_vol_test, y_spd_train, y_spd_test, y_cong_train, y_cong_test = train_test_split(
        X, y_volume, y_speed, y_congestion, test_size=0.20, random_state=42
    )

    # 4. Feature Preprocessing Pipeline
    preprocessor = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), feature_cols_cat),
            ("num", StandardScaler(), feature_cols_num)
        ]
    )

    print("Fitting preprocessor...")
    X_train_proc = preprocessor.fit_transform(X_train)
    X_test_proc = preprocessor.transform(X_test)

    # 5. Train Volume Regressor (Random Forest + Gradient Boosting)
    print("Training Vehicle Volume Regressor (RandomForest)...")
    volume_model = RandomForestRegressor(n_estimators=120, max_depth=16, random_state=42, n_jobs=-1)
    volume_model.fit(X_train_proc, y_vol_train)
    y_vol_pred = volume_model.predict(X_test_proc)

    vol_r2 = r2_score(y_vol_test, y_vol_pred)
    vol_mae = mean_absolute_error(y_vol_test, y_vol_pred)
    vol_rmse = root_mean_squared_error(y_vol_test, y_vol_pred)
    print(f" Volume Model Performance -> R2: {vol_r2:.4f}, MAE: {vol_mae:.2f}, RMSE: {vol_rmse:.2f}")

    # 6. Train Speed Regressor (Gradient Boosting)
    print("Training Average Speed Regressor (GradientBoosting)...")
    speed_model = GradientBoostingRegressor(n_estimators=100, learning_rate=0.08, max_depth=6, random_state=42)
    speed_model.fit(X_train_proc, y_spd_train)
    y_spd_pred = speed_model.predict(X_test_proc)

    spd_r2 = r2_score(y_spd_test, y_spd_pred)
    spd_mae = mean_absolute_error(y_spd_test, y_spd_pred)
    spd_rmse = root_mean_squared_error(y_spd_test, y_spd_pred)
    print(f" Speed Model Performance  -> R2: {spd_r2:.4f}, MAE: {spd_mae:.2f}, RMSE: {spd_rmse:.2f}")

    # 7. Train Congestion Classifier (Random Forest Classifier)
    print("Training Congestion Level Classifier...")
    congestion_model = RandomForestClassifier(n_estimators=100, max_depth=12, random_state=42, n_jobs=-1)
    congestion_model.fit(X_train_proc, y_cong_train)
    y_cong_pred = congestion_model.predict(X_test_proc)

    cong_acc = accuracy_score(y_cong_test, y_cong_pred)
    print(f" Congestion Classifier Acc -> {cong_acc * 100:.2f}%")

    # 8. Package & Serialize Artifacts
    package = {
        "preprocessor": preprocessor,
        "volume_model": volume_model,
        "speed_model": speed_model,
        "congestion_model": congestion_model,
        "feature_cols_cat": feature_cols_cat,
        "feature_cols_num": feature_cols_num,
        "metrics": {
            "volume_r2": round(vol_r2, 4),
            "volume_mae": round(vol_mae, 2),
            "speed_r2": round(spd_r2, 4),
            "speed_mae": round(spd_mae, 2),
            "congestion_accuracy": round(cong_acc * 100, 2)
        }
    }

    model_output_file = os.path.join(models_dir, "traffic_model.pkl")
    joblib.dump(package, model_output_file)
    print(f"Successfully saved trained ML models to {model_output_file}!")

    return package["metrics"]

if __name__ == "__main__":
    train_and_export_models()
