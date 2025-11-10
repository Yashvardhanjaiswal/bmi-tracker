import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { 
  IonicModule, 
  ToastController, 
  LoadingController, 
  AlertController,
  NavController
} from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { addIcons } from 'ionicons';
import { 
  arrowBack, 
  mailOutline, 
  lockClosedOutline, 
  personOutline, 
  resizeOutline, 
  speedometerOutline, 
  calendarOutline, 
  maleFemaleOutline, 
  logInOutline, 
  keyOutline, 
  personAddOutline,
  warningOutline,
  fitness
} from 'ionicons/icons';
import { FirebaseService } from '../../services/firebase';

@Component({
  selector: 'app-auth',
  templateUrl: './auth.page.html',
  styleUrls: ['./auth.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, ReactiveFormsModule, FormsModule]
})
export class AuthPage {
  private firebaseService = inject(FirebaseService);
  private router = inject(Router);
   private navCtrl = inject(NavController);
  private fb = inject(FormBuilder);
  private toastCtrl = inject(ToastController);
  private loadingCtrl = inject(LoadingController);
  private alertCtrl = inject(AlertController);

  segmentValue = 'login';
  loginForm: FormGroup;
  signupForm: FormGroup;
  acceptTerms = false;
  showTermsError = false;

  constructor() {
    // Add all icons
    addIcons({
      arrowBack,
      mailOutline,
      lockClosedOutline,
      personOutline,
      resizeOutline,
      speedometerOutline,
      calendarOutline,
      maleFemaleOutline,
      logInOutline,
      keyOutline,
      personAddOutline,
      warningOutline,
      fitness
    });

    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });

    this.signupForm = this.fb.group({
      name: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      height: ['', [Validators.required, Validators.min(100), Validators.max(250)]],
      weight: ['', [Validators.required, Validators.min(30), Validators.max(300)]],
      age: ['', [Validators.required, Validators.min(1), Validators.max(120)]],
      gender: ['', Validators.required]
    });
  }

  async onLogin() {
    // Mark all fields as touched to trigger validation messages
    this.markAllFieldsAsTouched(this.loginForm);
    
    if (this.loginForm.valid) {
      const loading = await this.loadingCtrl.create({ 
        message: 'Signing in...',
        spinner: 'crescent'
      });
      await loading.present();

      try {
        const { email, password } = this.loginForm.value;
        await this.firebaseService.signIn(email, password);
        await this.showToast('Welcome back! Login successful!', 'success');
        this.router.navigate(['/dashboard']);
      } catch (error: any) {
        await this.showToast(this.getAuthErrorMessage(error.code), 'danger');
      } finally {
        await loading.dismiss();
      }
    } else {
      await this.showToast('Please fix the validation errors before submitting', 'warning');
    }
  }

  async onSignUp() {
    // Mark all fields as touched to trigger validation messages
    this.markAllFieldsAsTouched(this.signupForm);
    
    // Check if terms are accepted
    if (!this.acceptTerms) {
      this.showTermsError = true;
      await this.showToast('Please accept the Terms and Conditions', 'warning');
      return;
    }

    this.showTermsError = false;

    if (this.signupForm.valid) {
      const loading = await this.loadingCtrl.create({ 
        message: 'Creating your account...',
        spinner: 'crescent'
      });
      await loading.present();

      try {
        const { email, password, name, height, weight, age, gender } = this.signupForm.value;
        const userData = { 
          name, 
          email, 
          height: Number(height), 
          weight: Number(weight), 
          age: Number(age), 
          gender 
        };
        
        // Create account in Firebase
        await this.firebaseService.signUp(email, password, userData);
        
        // Show success message and switch to login
        await loading.dismiss();
        await this.showToast('Account created successfully! Please login with your credentials.', 'success');
        
        // Switch to login segment and pre-fill email
        this.segmentValue = 'login';
        this.loginForm.patchValue({
          email: email,
          password: '' // Clear password for security
        });
        
      } catch (error: any) {
        await loading.dismiss();
        await this.showToast(this.getAuthErrorMessage(error.code), 'danger');
      }
    } else {
      await this.showToast('Please fix the validation errors before submitting', 'warning');
    }
  }

  async forgotPassword() {
    const alert = await this.alertCtrl.create({
      header: 'Reset Password',
      subHeader: 'Enter your email to receive a reset link',
      inputs: [
        {
          name: 'email',
          type: 'email',
          placeholder: 'Your email address',
          attributes: {
            required: true
          }
        }
      ],
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
          cssClass: 'secondary'
        },
        {
          text: 'Send Reset Link',
          handler: (data) => {
            if (data.email) {
              this.sendPasswordResetEmail(data.email);
              return true;
            } else {
              this.showToast('Please enter a valid email address', 'warning');
              return false;
            }
          }
        }
      ]
    });

    await alert.present();
  }

  async sendPasswordResetEmail(email: string) {
    const loading = await this.loadingCtrl.create({ 
      message: 'Sending reset link...',
      spinner: 'crescent'
    });
    await loading.present();

    try {
      await this.firebaseService.sendPasswordResetEmail(email);
      await this.showToast('Password reset email sent! Check your inbox.', 'success');
    } catch (error: any) {
      await this.showToast(this.getAuthErrorMessage(error.code), 'danger');
    } finally {
      await loading.dismiss();
    }
  }

  switchToLogin() {
    this.segmentValue = 'login';
    this.showTermsError = false;
    // Reset forms when switching
    this.loginForm.reset();
    this.signupForm.reset();
    this.acceptTerms = false;
  }

  onTermsChange() {
    this.showTermsError = false;
  }

  openTerms() {
    // You can implement navigation to terms page
    this.router.navigate(['/terms']);
  }

  openPrivacy() {
    // You can implement navigation to privacy policy page
    this.router.navigate(['/privacy']);
  }

  // Helper method to mark a specific field as touched
  markFieldAsTouched(form: FormGroup, fieldName: string) {
    const control = form.get(fieldName);
    if (control) {
      control.markAsTouched();
    }
  }

  // Helper method to mark all form fields as touched
  markAllFieldsAsTouched(form: FormGroup) {
    Object.keys(form.controls).forEach(field => {
      const control = form.get(field);
      if (control) {
        control.markAsTouched();
      }
    });
  }

  private getAuthErrorMessage(code: string): string {
    const messages: { [key: string]: string } = {
      'auth/invalid-email': 'Invalid email address format',
      'auth/user-disabled': 'This account has been disabled',
      'auth/user-not-found': 'No account found with this email',
      'auth/wrong-password': 'Incorrect password. Please try again.',
      'auth/email-already-in-use': 'This email is already registered. Please login instead.',
      'auth/weak-password': 'Password should be at least 6 characters long',
      'auth/network-request-failed': 'Network error. Please check your connection.',
      'auth/too-many-requests': 'Too many attempts. Please try again later.',
      'auth/invalid-credential': 'Invalid login credentials. Please check your email and password.',
      'auth/missing-email': 'Please enter an email address',
      'auth/invalid-verification-code': 'Invalid verification code',
      'auth/invalid-verification-id': 'Invalid verification ID'
    };
    return messages[code] || 'An unexpected error occurred. Please try again.';
  }

  private async showToast(message: string, type: 'success' | 'danger' | 'warning' = 'success') {
    const toast = await this.toastCtrl.create({
      message,
      duration: 3000,
      position: 'bottom',
      color: type,
      buttons: [
        {
          text: 'OK',
          role: 'cancel'
        }
      ]
    });
    await toast.present();
  }

  // Optional: Method to switch to signup
  switchToSignup() {
    this.segmentValue = 'signup';
    this.showTermsError = false;
  }
   goBack() {
    this.router.navigate(['/about']);
  }
}