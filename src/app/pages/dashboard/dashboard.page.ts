import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonicModule, AlertController, LoadingController, ToastController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FirebaseService } from '../../services/firebase';
import { BmiService } from '../../services/bmi';
import { PdfService } from '../../services/pdf';
import confetti from 'canvas-confetti'; // ADDED
import { addIcons } from 'ionicons';
import { personOutline,documentTextOutline,statsChartOutline,calculatorOutline,trendingUp,trendingDown,personCircle,logOutOutline } from 'ionicons/icons';
@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule]
})
export class DashboardPage implements OnInit {
  private firebaseService = inject(FirebaseService);
  private bmiService = inject(BmiService);
  private pdfService = inject(PdfService);
  private router = inject(Router);
  private alertCtrl = inject(AlertController);
  private loadingCtrl = inject(LoadingController);
  private toastCtrl = inject(ToastController);

  user = signal<any>(null);
  recentBMI = signal<any>(null);
  bmiTrend = signal<any>(null);
  isLoading = signal(true);
  
  // NEW: Animated BMI value
  animatedBMI = signal<number | null>(null);
  private animationInterval: any = null;

  constructor() {
    addIcons({
      personOutline,
      documentTextOutline,
      statsChartOutline,
      calculatorOutline,
      trendingUp,
      trendingDown,
      personCircle,
      logOutOutline
    });
  }

  async ngOnInit() {
    await this.loadUserData();
  }

  async loadUserData() {
    const user = this.firebaseService.getCurrentUser();
    if (user) {
      this.user.set(await this.firebaseService.getUserData(user.uid));
      const records = await this.firebaseService.getBMIRecords(user.uid);
      
      if (records.length > 0) {
        this.recentBMI.set(records[0]);
        
        // NEW: Animate the BMI value
        this.animateBMIValue((records[0] as any).bmi);
        
        // NEW: Launch confetti when BMI appears on dashboard
        this.launchConfetti();
        
        this.bmiTrend.set(this.bmiService.getBMITrend(records));
      } else {
        // No BMI records - don't show BMI section
        this.recentBMI.set(null);
      }
    }
    this.isLoading.set(false);
  }

  // NEW: Confetti animation method for dashboard
  private launchConfetti() {
    const duration = 2 * 1000; // Shorter duration for dashboard
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 25, spread: 300, ticks: 50, zIndex: 9999 };

    const interval = setInterval(() => {
      const timeLeft = animationEnd - Date.now();
      if (timeLeft <= 0) {
        clearInterval(interval);
        return;
      }

      const particleCount = 40 * (timeLeft / duration);
      // Single burst from bottom center for dashboard
      confetti({ ...defaults, particleCount, origin: { x: 0.5, y: 0.8 } });
    }, 250);
  }

  // NEW: BMI animation method for dashboard
  private animateBMIValue(finalBMI: number) {
    if (this.animationInterval) {
      clearInterval(this.animationInterval);
    }

    const duration = 1500; // 1.5 seconds
    const steps = 25;
    const stepTime = duration / steps;
    let currentStep = 0;
    
    this.animatedBMI.set(0);

    this.animationInterval = setInterval(() => {
      currentStep++;
      
      if (currentStep >= steps) {
        this.animatedBMI.set(finalBMI);
        clearInterval(this.animationInterval);
      } else {
        const progress = this.easeOutCubic(currentStep / steps);
        const currentValue = progress * finalBMI;
        this.animatedBMI.set(Number(currentValue.toFixed(1)));
      }
    }, stepTime);
  }

  // NEW: Easing function
  private easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
  }

  getWelcomeMessage(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }

  getAbsoluteValue(value: number): number {
    return Math.abs(value);
  }

  async generateReport() {
    const loading = await this.loadingCtrl.create({
      message: 'Generating PDF report...'
    });
    await loading.present();

    try {
      
      await this.pdfService.generateHealthReport();
      await this.showToast('PDF report downloaded!', 'success');
    } catch (error) {
      await this.showToast('Error generating report', 'danger');
    } finally {
      await loading.dismiss();
    }
  }

  async signOut() {
    const alert = await this.alertCtrl.create({
      header: 'Sign Out',
      message: 'Are you sure you want to sign out?',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { 
          text: 'Sign Out', 
          role: 'confirm',
          handler: () => {
            this.firebaseService.signOut();
            this.router.navigate(['/auth']);
          }
        }
      ]
    });
    await alert.present();
  }

  navigateToBMICalculator() {
    this.router.navigate(['/bmi-calculator']);
  }

  navigateToProgress() {
    this.router.navigate(['/progress']);
  }

  navigateToProfile() {
    this.router.navigate(['/profile']);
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
}