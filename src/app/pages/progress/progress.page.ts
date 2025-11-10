import { Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule, AlertController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FirebaseService } from '../../services/firebase';
import { BmiService } from '../../services/bmi';
import { addIcons } from 'ionicons';
// Chart.js
import { Chart, registerables } from 'chart.js';
import { addOutline, downloadOutline, statsChartOutline, trendingDown, trendingUp } from 'ionicons/icons';
Chart.register(...registerables);

@Component({
  selector: 'app-progress',
  templateUrl: './progress.page.html',
  styleUrls: ['./progress.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule]
})
export class ProgressPage implements OnInit {
  private firebaseService = inject(FirebaseService);
  private bmiService = inject(BmiService);
  private router = inject(Router);
  private alertCtrl = inject(AlertController);

  bmiRecords = signal<any[]>([]);
  isLoading = signal(true);
  chart: any;
  chartRef = viewChild<"canvas">("bmiChart");

  // Chart options
  chartType = signal<'line' | 'bar'>('line');
  timeRange = signal<'week' | 'month' | 'all'>('month');

  constructor() {
    addIcons({
  downloadOutline,statsChartOutline,addOutline,trendingUp,trendingDown
});
  }

  async ngOnInit() {
    await this.loadBMIRecords();
  }

  async loadBMIRecords() {
    const user = this.firebaseService.getCurrentUser();
    if (user) {
      const records = await this.firebaseService.getBMIRecords(user.uid);
      this.bmiRecords.set(records);
      this.createChart(records);
    }
    this.isLoading.set(false);
  }

  createChart(records: any[]) {
    if (this.chart) {
      this.chart.destroy();
    }

    const sortedRecords = [...records].reverse(); // Oldest to newest
    const labels = sortedRecords.map(record => 
      new Date(record.timestamp).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      })
    );
    
    const bmiData = sortedRecords.map(record => record.bmi);

    const ctx = document.getElementById('bmiChart') as HTMLCanvasElement;
    if (!ctx) return;

    this.chart = new Chart(ctx, {
      type: this.chartType(),
      data: {
        labels: labels,
        datasets: [{
          label: 'BMI Progress',
          data: bmiData,
          borderColor: '#667eea',
          backgroundColor: this.chartType() === 'line' ? 'transparent' : 'rgba(102, 126, 234, 0.3)',
          borderWidth: 3,
          fill: this.chartType() === 'line',
          tension: 0.4,
          pointBackgroundColor: '#667eea',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 6,
          pointHoverRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            titleFont: { size: 14 },
            bodyFont: { size: 13 },
            padding: 12,
            displayColors: false,
            callbacks: {
              label: function(context) {
                return `BMI: ${context.parsed.y}`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: false,
            grid: {
              color: 'rgba(0, 0, 0, 0.1)'
            },
            ticks: {
              font: { size: 12 }
            }
          },
          x: {
            grid: {
              display: false
            },
            ticks: {
              font: { size: 11 },
              maxRotation: 45
            }
          }
        }
      }
    });
  }

  getProgressStats() {
    const records = this.bmiRecords();
    if (records.length < 2) {
      return null;
    }

    const firstRecord = records[records.length - 1];
    const latestRecord = records[0];
    const change = latestRecord.bmi - firstRecord.bmi;
    const percentageChange = (change / firstRecord.bmi) * 100;

    return {
      initialBMI: firstRecord.bmi,
      currentBMI: latestRecord.bmi,
      change: change,
      percentageChange: percentageChange,
      trend: change > 0 ? 'increasing' : change < 0 ? 'decreasing' : 'stable'
    };
  }

  onChartTypeChange(event: any) {
    const type = event.detail.value;
    if (type === 'line' || type === 'bar') {
      this.chartType.set(type);
      this.createChart(this.bmiRecords());
    }
  }

  onTimeRangeChange(event: any) {
    const range = event.detail.value;
    if (range === 'week' || range === 'month' || range === 'all') {
      this.timeRange.set(range);
      this.createChart(this.bmiRecords());
    }
  }

  getAbsoluteValue(value: number): number {
    return Math.abs(value);
  }

  getTrendIcon(trend: string): string {
    return trend === 'increasing' ? 'trending-up' : 
           trend === 'decreasing' ? 'trending-down' : 'trending-neutral';
  }

  getTrendColor(trend: string): string {
    return trend === 'decreasing' ? 'success' : 
           trend === 'increasing' ? 'danger' : 'medium';
  }

  navigateToBMICalculator() {
    this.router.navigate(['/bmi-calculator']);
  }

  async exportData() {
    const alert = await this.alertCtrl.create({
      header: 'Export Data',
      message: 'This feature will allow you to export your BMI data as CSV or include it in PDF reports.',
      buttons: ['OK']
    });
    await alert.present();
  }
}