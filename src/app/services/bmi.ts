import { Injectable } from '@angular/core';

export interface BMIResult {
  bmi: number;
  category: string;
  color: string;
  healthRisk: string;
  recommendation: string;
  
}

@Injectable({
  providedIn: 'root'
})
export class BmiService {
  
  calculateBMI(height: number, weight: number): BMIResult {
    const heightInMeters = height / 100;
    const bmi = weight / (heightInMeters * heightInMeters);
    const roundedBMI = Math.round(bmi * 10) / 10;
    
    return this.categorizeBMI(roundedBMI);
  }

  private categorizeBMI(bmi: number): BMIResult {
    if (bmi < 18.5) {
      return {
        bmi,
        category: 'Underweight',
        color: 'warning',
        healthRisk: 'Malnutrition risk',
        recommendation: 'You should consider gaining weight through balanced nutrition and strength training.'
      };
    } else if (bmi >= 18.5 && bmi <= 24.9) {
      return {
        bmi,
        category: 'Normal weight',
        color: 'success',
        healthRisk: 'Low risk',
        recommendation: 'Maintain your healthy weight with regular exercise and balanced diet.'
      };
    } else if (bmi >= 25 && bmi <= 29.9) {
      return {
        bmi,
        category: 'Overweight',
        color: 'warning',
        healthRisk: 'Enhanced risk',
        recommendation: 'Consider moderate weight loss through diet and increased physical activity.'
      };
    } else {
      return {
        bmi,
        category: 'Obesity',
        color: 'danger',
        healthRisk: 'High risk',
        recommendation: 'Consult with healthcare professional for weight management guidance.'
      };
    }
  }

  getBMITrend(records: any[]): { trend: string; change: number } {
    if (records.length < 2) {
      return { trend: 'stable', change: 0 };
    }

    const recent = records[0].bmi;
    const previous = records[1].bmi;
    const change = recent - previous;

    if (change > 0.5) return { trend: 'increasing', change };
    if (change < -0.5) return { trend: 'decreasing', change };
    return { trend: 'stable', change };
  }
}