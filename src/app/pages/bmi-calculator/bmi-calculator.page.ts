import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { IonicModule, ToastController, AlertController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FirebaseService } from '../../services/firebase';
import { BmiService, BMIResult } from '../../services/bmi';
import confetti from 'canvas-confetti'; // ADDED
import { addIcons } from 'ionicons';
import {warning, checkmarkCircle,alertCircle,alert, informationCircleOutline, resizeOutline, speedometerOutline, heartCircleOutline, bulbOutline, refreshOutline,medkitOutline } from 'ionicons/icons';
@Component({
  selector: 'app-bmi-calculator',
  templateUrl: './bmi-calculator.page.html',
  styleUrls: ['./bmi-calculator.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, ReactiveFormsModule]
})
export class BmiCalculatorPage {
  private firebaseService = inject(FirebaseService);
  private bmiService = inject(BmiService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private toastCtrl = inject(ToastController);
  private alertCtrl = inject(AlertController);

  bmiForm: FormGroup;
  bmiResult = signal<BMIResult | null>(null);
  showResult = signal(false);
  isLoading = signal(false);
  
  // NEW: Animated BMI value signal
  animatedBMI = signal<number | null>(null);
  private animationInterval: any = null;

  // BMI Categories for reference
  bmiCategories = [
    { range: 'Below 18.5', category: 'Underweight', color: 'warning', icon: 'warning' },
    { range: '18.5 - 24.9', category: 'Normal weight', color: 'success', icon: 'checkmark-circle' },
    { range: '25 - 29.9', category: 'Overweight', color: 'warning', icon: 'alert-circle' },
    { range: '30 and above', category: 'Obesity', color: 'danger', icon: 'alert' }
  ];

  constructor() {
    addIcons({
      warning,
      checkmarkCircle,
      alertCircle,
      alert,
      informationCircleOutline,
      resizeOutline,
      speedometerOutline,
      heartCircleOutline,
      bulbOutline,
      refreshOutline,
      medkitOutline
    });
    this.bmiForm = this.fb.group({
      height: ['', [Validators.required, Validators.min(50), Validators.max(250)]],
      weight: ['', [Validators.required, Validators.min(20), Validators.max(300)]]
    });
  }

  async calculateBMI() {
    if (this.bmiForm.valid) {
      this.isLoading.set(true);
      
      // Simulate calculation delay for better UX
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const { height, weight } = this.bmiForm.value;
      const result = this.bmiService.calculateBMI(height, weight);
      
      this.bmiResult.set(result);
      this.showResult.set(true);
      this.isLoading.set(false);

      // NEW: Start number animation
      this.animateBMIValue(result.bmi);
      
      // NEW: Launch confetti when BMI is calculated
      this.launchConfetti();
      
      // Save to Firestore
      await this.saveBMIRecord(result);
      
      await this.showToast(`BMI calculated: ${result.bmi} (${result.category})`, 'success');
    }
  }

  // NEW: Confetti animation method
  private launchConfetti() {
    const duration = 3 * 1000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        clearInterval(interval);
        return;
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({ ...defaults, particleCount, origin: { x: 0.2, y: 0.6 } });
      confetti({ ...defaults, particleCount, origin: { x: 0.8, y: 0.6 } });
    }, 250);
  }

  // NEW: BMI number animation method
  private animateBMIValue(finalBMI: number) {
    // Clear any existing animation
    if (this.animationInterval) {
      clearInterval(this.animationInterval);
    }

    const duration = 2000; // 2 seconds
    const steps = 30;
    const stepTime = duration / steps;
    let currentStep = 0;
    
    // Start from 0 or a low value
    this.animatedBMI.set(0);

    this.animationInterval = setInterval(() => {
      currentStep++;
      
      if (currentStep >= steps) {
        // Final value
        this.animatedBMI.set(finalBMI);
        clearInterval(this.animationInterval);
      } else {
        // Easing function for smooth animation
        const progress = this.easeOutCubic(currentStep / steps);
        const currentValue = progress * finalBMI;
        this.animatedBMI.set(Number(currentValue.toFixed(1)));
      }
    }, stepTime);
  }

  // NEW: Easing function for smooth animation
  private easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
  }

  private async saveBMIRecord(result: BMIResult) {
    const user = this.firebaseService.getCurrentUser();
    if (user) {
      try {
        await this.firebaseService.saveBMIRecord(user.uid, {
          bmi: result.bmi,
          category: result.category,
          color: result.color,
          healthRisk: result.healthRisk,
          recommendation: result.recommendation,
          height: this.bmiForm.value.height,
          weight: this.bmiForm.value.weight,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error('Error saving BMI record:', error);
      }
    }
  }

  resetCalculator() {
    // NEW: Clear animation when resetting
    if (this.animationInterval) {
      clearInterval(this.animationInterval);
    }
    this.bmiForm.reset();
    this.showResult.set(false);
    this.bmiResult.set(null);
    this.animatedBMI.set(null);
  }

  navigateToRecommendations() {
    this.router.navigate(['/recommendations']);
  }

  private async showToast(message: string, type: 'success' | 'danger' | 'warning' = 'success') {
  const toast = await this.toastCtrl.create({
    message,
    duration: 3000,
    position: 'bottom',
    cssClass: `custom-toast toast-${type}`,
    buttons: [
      {
        text: 'OK',
        role: 'cancel',
        handler: () => {
          console.log('Toast dismissed');
        }
      }
    ]
  });
  await toast.present();
}

  getBMIIcon(category: string): string {
    const icons: { [key: string]: string } = {
      'Underweight': 'trending-down',
      'Normal weight': 'trending-up',
      'Overweight': 'trending-up',
      'Obesity': 'warning'
    };
    return icons[category] || 'help';
  }

  async showBMIGuide() {
    const alert = await this.alertCtrl.create({
      header: 'BMI Categories Guide',
      message: `
        <div class="bmi-guide">
          ${this.bmiCategories.map(cat => `
            <div class="guide-item ${cat.color}">
              <ion-icon name="${cat.icon}" slot="start"></ion-icon>
              <strong>${cat.range}</strong> - ${cat.category}
            </div>
          `).join('')}
        </div>
      `,
      buttons: ['Got it'],
      cssClass: 'bmi-guide-alert'
    });
    await alert.present();
  }
}