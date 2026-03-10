import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import matplotlib.pyplot as plt

# 1. Dataset Simulation
def generate_sample_data():
    dates = pd.date_range(start='2024-01-01', periods=365)
    data = []
    for date in dates:
        month = date.month
        day_of_week = date.dayofweek
        
        # Base demand
        demand = 100
        
        # Seasonality
        if month in [11, 12]: demand *= 1.5  # Winter/Holiday peak
        if month in [6, 7, 8]: demand *= 1.2 # Summer peak
        
        # Promotion (randomly 10% of days)
        promo = 1 if np.random.random() > 0.9 else 0
        if promo: demand *= 1.4
        
        # Holiday (specific dates)
        holiday = 1 if (month == 12 and date.day == 25) or (month == 1 and date.day == 1) else 0
        if holiday: demand *= 2.0
        
        # Add noise
        demand = int(demand + np.random.normal(0, 10))
        
        data.append({
            'date': date,
            'sales': max(0, demand),
            'promotion': promo,
            'holiday': holiday,
            'price': 19.99,
            'customer_trend': 0.8
        })
    return pd.DataFrame(data)

# 2. Preprocessing
df = generate_sample_data()
df['month'] = df['date'].dt.month
df['day'] = df['date'].dt.day
df['day_of_week'] = df['date'].dt.dayofweek

# Features and Target
X = df[['month', 'day', 'day_of_week', 'promotion', 'holiday', 'price', 'customer_trend']]
y = df['sales']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# 3. Model Training
model = RandomForestRegressor(n_estimators=100, random_state=42)
model.fit(X_train, y_train)

# 4. Evaluation
predictions = model.predict(X_test)
mae = mean_absolute_error(y_test, predictions)
print(f"Mean Absolute Error: {mae:.2f}")

# 5. Visualization (Example)
plt.figure(figsize=(10, 6))
plt.plot(y_test.values[:50], label='Actual')
plt.plot(predictions[:50], label='Predicted')
plt.title('Actual vs Predicted Demand')
plt.legend()
plt.show()

# 6. Prediction Function
def predict_demand(month, day, day_of_week, promo, holiday, price, trend):
    features = np.array([[month, day, day_of_week, promo, holiday, price, trend]])
    return model.predict(features)[0]

print(f"Predicted Demand for a Holiday: {predict_demand(12, 25, 3, 0, 1, 19.99, 0.8):.0f}")
