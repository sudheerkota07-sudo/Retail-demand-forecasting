import { RandomForestRegression } from 'ml-random-forest';

export interface SalesData {
  date: string;
  product_id: string;
  store_id: string;
  sales: number;
  promotion: number;
  holiday: number;
  season: string;
  price: number;
  customer_trend: number;
}

export interface PredictionInput {
  date: Date;
  product_id: string;
  promotion: number;
  holiday: number;
  price: number;
  customer_trend: number;
}

export class DemandForecaster {
  private model: RandomForestRegression | null = null;
  private seasonMap: Record<string, number> = {
    'Spring': 0,
    'Summer': 1,
    'Autumn': 2,
    'Winter': 3
  };

  private preprocess(data: SalesData[]) {
    const X: number[][] = [];
    const y: number[] = [];

    data.forEach(row => {
      const date = new Date(row.date);
      X.push([
        date.getMonth(),
        date.getDate(),
        date.getDay(), // Day of week
        this.seasonMap[row.season] || 0,
        row.promotion,
        row.holiday,
        row.price,
        row.customer_trend
      ]);
      y.push(row.sales);
    });

    return { X, y };
  }

  train(data: SalesData[]) {
    const { X, y } = this.preprocess(data);
    
    this.model = new RandomForestRegression({
      nEstimators: 50,
      seed: 42
    });
    
    this.model.train(X, y);
  }

  predict(input: PredictionInput): number {
    if (!this.model) throw new Error("Model not trained");

    const month = input.date.getMonth();
    const dayOfMonth = input.date.getDate();
    const dayOfWeek = input.date.getDay();
    
    // Simple season logic for prediction
    const seasonIdx = Math.floor(month / 3) % 4;

    const features = [
      month,
      dayOfMonth,
      dayOfWeek,
      seasonIdx,
      input.promotion,
      input.holiday,
      input.price,
      input.customer_trend
    ];

    const prediction = this.model.predict([features])[0];
    return Math.max(0, Math.round(prediction));
  }
}
