import { Component, OnInit, inject, signal, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { IonicModule, ToastController, AlertController, LoadingController, Platform, ActionSheetController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FirebaseService } from '../../services/firebase';
import { ImageUploadService } from '../../services/image-upload';
import { addIcons } from 'ionicons';
import { pencil, image, camera, close ,logOutOutline,trashOutline,cameraOutline,medkitOutline,statsChartOutline,speedometerOutline,resizeOutline,maleFemaleOutline,calendarOutline,mailOutline,personOutline,} from 'ionicons/icons';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, ReactiveFormsModule]
})
export class ProfilePage implements OnInit {
  private firebaseService = inject(FirebaseService);
  private imageUploadService = inject(ImageUploadService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private toastCtrl = inject(ToastController);
  private alertCtrl = inject(AlertController);
  private loadingCtrl = inject(LoadingController);
  private platform = inject(Platform);
  private actionSheetCtrl = inject(ActionSheetController);

  @ViewChild('videoElement') videoElementRef!: ElementRef<HTMLVideoElement>;
  
  profileForm: FormGroup;
  user = signal<any>(null);
  isLoading = signal(true);
  isEditing = signal(false);
  profileImage = signal<string | null>(null);
  
  // Camera preview state
  showCameraPreview = signal(false);
  private mediaStream: MediaStream | null = null;

  constructor() {
    addIcons({ pencil, camera, image, close, logOutOutline, trashOutline, cameraOutline, medkitOutline, statsChartOutline, speedometerOutline, resizeOutline, maleFemaleOutline, calendarOutline, mailOutline, personOutline });
    this.profileForm = this.fb.group({
      name: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      height: ['', [Validators.required, Validators.min(50), Validators.max(250)]],
      weight: ['', [Validators.required, Validators.min(20), Validators.max(300)]],
      age: ['', [Validators.required, Validators.min(1), Validators.max(120)]],
      gender: ['', Validators.required]
    });
  }
  // Add these below existing signals
showPersonalInfo = signal(true);
showHealthMetrics = signal(true);
showAccountActions = signal(true);
showAppInfo = signal(true);

// Toggle methods
toggleSection(section: string) {
  switch (section) {
    case 'personal':
      this.showPersonalInfo.set(!this.showPersonalInfo());
      break;
    case 'health':
      this.showHealthMetrics.set(!this.showHealthMetrics());
      break;
    case 'account':
      this.showAccountActions.set(!this.showAccountActions());
      break;
    case 'appinfo':
      this.showAppInfo.set(!this.showAppInfo());
      break;
  }
}

  async ngOnInit() {
    await this.loadUserProfile();
  }

  async loadUserProfile() {
    const currentUser = this.firebaseService.getCurrentUser();
    if (currentUser) {
      const userData = await this.firebaseService.getUserData(currentUser.uid);
      this.user.set(userData);
      
      if (userData) {
        this.profileForm.patchValue({
          name: userData['name'],
          email: userData['email'],
          height: userData['height'],
          weight: userData['weight'],
          age: userData['age'],
          gender: userData['gender']
        });
        
        if (userData['photoURL']) {
          this.profileImage.set(userData['photoURL']);
        }
      }
    }
    this.isLoading.set(false);
  }

  async updateProfile() {
    if (this.profileForm.valid) {
      const user = this.firebaseService.getCurrentUser();
      if (user) {
        try {
          await this.firebaseService.saveUserData(user.uid, {
            ...this.profileForm.value,
            photoURL: this.profileImage(),
            updatedAt: new Date()
          });
          
          await this.showToast('Profile updated successfully!', 'success');
          this.isEditing.set(false);
          await this.loadUserProfile();
        } catch (error) {
          await this.showToast('Error updating profile', 'danger');
        }
      }
    }
  }

  async changeProfileImage() {
    const actionSheet = await this.actionSheetCtrl.create({
      header: 'Change Profile Photo',
      buttons: [
        {
          text: 'Take Photo',
          icon: 'camera',
          handler: () => this.capturePhoto()
        },
        {
          text: 'Choose from Gallery',
          icon: 'image',
          handler: () => this.chooseFromGallery()
        },
        {
          text: 'Cancel',
          icon: 'close',
          role: 'cancel'
        }
      ]
    });
    await actionSheet.present();
  }

  async capturePhoto() {
    try {
      if (this.platform.is('capacitor')) {
        // Mobile: Use Capacitor Camera
        const loading = await this.loadingCtrl.create({
          message: 'Opening camera...'
        });
        await loading.present();

        try {
          const image = await Camera.getPhoto({
            quality: 90,
            allowEditing: true,
            resultType: CameraResultType.DataUrl,
            source: CameraSource.Camera
          });
          
          await this.uploadAndSaveImage(image.dataUrl!);
        } finally {
          await loading.dismiss();
        }
      } else {
        // Desktop: Show in-page camera preview
        this.showCameraPreview.set(true);
        setTimeout(() => this.setupCamera(), 100);
      }
    } catch (error) {
      console.error('Camera access denied or error:', error);
      this.showCameraPreview.set(false);
      await this.showToast('Camera access denied or error occurred', 'danger');
    }
  }

  chooseFromGallery() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (event: any) => {
      const file = event.target.files[0];
      if (file) {
        const loading = await this.loadingCtrl.create({
          message: 'Uploading image...'
        });
        await loading.present();

        try {
          const reader = new FileReader();
          reader.onload = async () => {
            await this.uploadAndSaveImage(reader.result as string);
          };
          reader.readAsDataURL(file);
        } finally {
          await loading.dismiss();
        }
      }
    };
    input.click();
  }

  private async setupCamera() {
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user' } 
      });
      const video = this.videoElementRef.nativeElement;
      video.srcObject = this.mediaStream;
      await video.play();
    } catch (error) {
      console.error('Error accessing camera:', error);
      this.showCameraPreview.set(false);
      await this.showToast('Error accessing camera', 'danger');
    }
  }

  async captureDesktopPhoto() {
    if (!this.mediaStream) return;

    const loading = await this.loadingCtrl.create({
      message: 'Capturing photo...'
    });
    await loading.present();

    try {
      const video = this.videoElementRef.nativeElement;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageDataUrl = canvas.toDataURL('image/png');
        await this.uploadAndSaveImage(imageDataUrl);
      }
    } finally {
      await loading.dismiss();
      this.cleanupCamera();
    }
  }

  cancelCamera() {
    this.cleanupCamera();
  }

  private cleanupCamera() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
    this.showCameraPreview.set(false);
  }

  private async uploadAndSaveImage(imageDataUrl: string) {
    try {
      // Upload to ImgBB
      const imageUrl = await this.imageUploadService.uploadImage(imageDataUrl);
      
      // Update profile image
      this.profileImage.set(imageUrl);
      
      // Save to user profile
      const user = this.firebaseService.getCurrentUser();
      if (user) {
        await this.firebaseService.saveUserData(user.uid, {
          ...this.user(),
          photoURL: imageUrl,
          updatedAt: new Date()
        });
      }
      
      await this.showToast('Profile photo updated!', 'success');
    } catch (error) {
      console.error('Error uploading image:', error);
      await this.showToast('Error uploading image', 'danger');
    }
  }

  cancelEdit() {
    this.isEditing.set(false);
    this.loadUserProfile();
  }

  navigateToProgress() {
    this.router.navigate(['/progress']);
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
          role: 'cancel'
        }
      ]
    });
    await toast.present();
  }

  getBMIStatus(): { bmi: number; category: string; color: string } | null {
    const user = this.user();
    if (!user || !user['height'] || !user['weight']) return null;

    const heightInMeters = user['height'] / 100;
    const bmi = user['weight'] / (heightInMeters * heightInMeters);
    const roundedBMI = Math.round(bmi * 10) / 10;

    if (bmi < 18.5) {
      return { bmi: roundedBMI, category: 'Underweight', color: 'warning' };
    } else if (bmi >= 18.5 && bmi <= 24.9) {
      return { bmi: roundedBMI, category: 'Normal weight', color: 'success' };
    } else if (bmi >= 25 && bmi <= 29.9) {
      return { bmi: roundedBMI, category: 'Overweight', color: 'warning' };
    } else {
      return { bmi: roundedBMI, category: 'Obesity', color: 'danger' };
    }
  }

  async deleteAccount() {
    const alert = await this.alertCtrl.create({
      header: 'Delete Account',
      message: 'Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently lost.',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Delete',
          role: 'destructive',
          handler: () => {
            this.confirmDeleteAccount();
          }
        }
      ]
    });
    await alert.present();
  }

  async logout() {
    const alert = await this.alertCtrl.create({
      header: 'Logout',
      message: 'Are you sure you want to logout?',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Logout',
          handler: () => {
            this.firebaseService.signOut();
            this.router.navigate(['/landing']);
          }
        }
      ]
    });
    await alert.present();
  }

  async confirmDeleteAccount() {
    await this.showToast('Account deletion feature would be implemented here', 'success');
  }
}