import { Component, OnInit, inject } from '@angular/core';
import { IonicModule, Platform } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FirebaseService } from './services/firebase';

// Capacitor Imports - CORRECT SYNTAX for Capacitor v4+
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule],
})
export class AppComponent implements OnInit {
  private platform = inject(Platform);
  private firebaseService = inject(FirebaseService);

  constructor() {
    this.initializeApp();
  }

  ngOnInit() {
    // Check authentication state
    this.firebaseService.getCurrentUser();
  }

  async initializeApp() {
    try {
      await this.platform.ready();
      console.log('Platform ready - Capacitor app initialized');

      // ✅ Hide splash screen using Capacitor
      await this.hideSplashScreen();

      // ✅ Set status bar using Capacitor
      await this.setupStatusBar();

    } catch (error) {
      console.error('Error initializing app:', error);
      // Fallback: hide splash screen after timeout
      setTimeout(() => {
        this.hideSplashScreenFallback();
      }, 3000);
    }
  }

  private async hideSplashScreen() {
    try {
      // Method 1: Using Capacitor SplashScreen plugin
      await SplashScreen.hide();
      console.log('Splash screen hidden (Capacitor)');
    } catch (error) {
      console.warn('Error hiding splash screen:', error);
      this.hideSplashScreenFallback();
    }
  }

  private hideSplashScreenFallback() {
    // Fallback method for hiding splash screen
    const splash = document.getElementById('splash');
    if (splash) {
      splash.style.display = 'none';
    }
    
    // Alternative: Use CSS to hide any splash element
    const splashElements = document.querySelectorAll('[class*="splash"], [id*="splash"]');
    splashElements.forEach(element => {
      (element as HTMLElement).style.display = 'none';
    });
  }

  private async setupStatusBar() {
    try {
      // Using Capacitor StatusBar plugin
      await StatusBar.setBackgroundColor({ color: '#667eea' });
      await StatusBar.setStyle({ style: Style.Dark });
      console.log('Status bar configured (Capacitor)');
    } catch (error) {
      console.warn('Error setting up status bar:', error);
      // StatusBar might not be available on web platform
    }
  }
}