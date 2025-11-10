import { Component, inject } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, RouterLink } from '@angular/router';
import { addIcons } from 'ionicons';
import { arrowBack, heartOutline, checkmarkCircle, rocket } from 'ionicons/icons';

@Component({
  selector: 'app-about',
  templateUrl: './about.page.html',
  styleUrls: ['./about.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, RouterModule, RouterLink]
})
export class AboutPage {
  private router = inject(Router);

  constructor() {
    addIcons({
      arrowBack,
      heartOutline,
      checkmarkCircle,
      rocket
    });
  }

  goToLanding() {
    this.router.navigate(['/landing'], { replaceUrl: true });
  }
}