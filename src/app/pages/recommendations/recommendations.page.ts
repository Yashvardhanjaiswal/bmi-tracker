import { Component, OnInit, inject, signal } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FirebaseService } from '../../services/firebase';
import { BmiService } from '../../services/bmi';
import { addIcons } from 'ionicons';
import { happyOutline,heartOutline,moonOutline,waterOutline,nutritionOutline,fitnessOutline,restaurantOutline,barbellOutline,checkmarkOutline,bulbOutline,trendingDown,trendingUp,checkmarkCircle,warning } from 'ionicons/icons';
interface Recommendation {
  category: string;
  title: string;
  description: string;
  tips: string[];
  exercises: string[];
  foods: string[];
  color: string;
  icon: string;
}

@Component({
  selector: 'app-recommendations',
  templateUrl: './recommendations.page.html',
  styleUrls: ['./recommendations.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule]
})
export class RecommendationsPage implements OnInit {
  private firebaseService = inject(FirebaseService);
  private bmiService = inject(BmiService);

  currentBMI = signal<any>(null);
  recommendations = signal<Recommendation[]>([]);
  selectedCategory = signal<string>('all');
  isLoading = signal(true);

  // All recommendations data
  allRecommendations: Recommendation[] = [
    {
      category: 'Underweight',
      title: 'Healthy Weight Gain Plan',
      description: 'Focus on nutrient-dense foods and strength training to build healthy weight.',
      tips: [
        'Eat more frequent, smaller meals throughout the day',
        'Include protein-rich foods in every meal',
        'Choose healthy fats like avocados, nuts, and olive oil',
        'Incorporate strength training exercises',
        'Get adequate sleep for muscle recovery'
      ],
      exercises: [
        'Strength training 3-4 times per week',
        'Compound exercises (squats, deadlifts)',
        'Resistance band workouts',
        'Bodyweight exercises'
      ],
      foods: [
        'Lean proteins (chicken, fish, tofu)',
        'Whole grains (brown rice, quinoa)',
        'Healthy fats (avocado, nuts, olive oil)',
        'Dairy products (milk, yogurt, cheese)'
      ],
      color: 'warning',
      icon: 'trending-up'
    },
    {
      category: 'Normal weight',
      title: 'Weight Maintenance Guide',
      description: 'Maintain your healthy weight with balanced nutrition and regular activity.',
      tips: [
        'Continue with balanced, portion-controlled meals',
        'Stay physically active with varied exercises',
        'Monitor your weight weekly',
        'Stay hydrated throughout the day',
        'Get regular health check-ups'
      ],
      exercises: [
        'Cardio 3-5 times per week',
        'Strength training 2-3 times per week',
        'Flexibility exercises (yoga, stretching)',
        'Active hobbies (dancing, hiking)'
      ],
      foods: [
        'Colorful fruits and vegetables',
        'Lean proteins and plant-based proteins',
        'Whole grains and complex carbs',
        'Healthy fats in moderation'
      ],
      color: 'success',
      icon: 'checkmark-circle'
    },
    {
      category: 'Overweight',
      title: 'Healthy Weight Loss Strategy',
      description: 'Gradual weight loss through sustainable diet and exercise changes.',
      tips: [
        'Create a calorie deficit through diet and exercise',
        'Focus on whole, unprocessed foods',
        'Increase daily physical activity',
        'Practice mindful eating',
        'Set realistic weight loss goals'
      ],
      exercises: [
        'Cardio 4-6 times per week',
        'Strength training 2-3 times per week',
        'Low-impact activities (swimming, cycling)',
        'Daily walking (10,000 steps)'
      ],
      foods: [
        'High-fiber vegetables',
        'Lean protein sources',
        'Low-glycemic fruits',
        'Plenty of water and herbal teas'
      ],
      color: 'warning',
      icon: 'trending-down'
    },
    {
      category: 'Obesity',
      title: 'Comprehensive Weight Management',
      description: 'Structured approach to weight loss with professional guidance.',
      tips: [
        'Consult with healthcare professionals',
        'Start with small, sustainable changes',
        'Focus on long-term lifestyle changes',
        'Join support groups or programs',
        'Track progress regularly'
      ],
      exercises: [
        'Start with low-impact cardio',
        'Gradually increase activity level',
        'Water aerobics or swimming',
        'Supervised exercise programs'
      ],
      foods: [
        'Portion-controlled meals',
        'High-volume, low-calorie foods',
        'Lean proteins and vegetables',
        'Limited processed foods and sugars'
      ],
      color: 'danger',
      icon: 'alert'
    }
  ];
  constructor (){
    addIcons({
      happyOutline,heartOutline,moonOutline,waterOutline,nutritionOutline,fitnessOutline,restaurantOutline,barbellOutline,checkmarkOutline,bulbOutline,trendingDown,trendingUp,checkmarkCircle,warning
    })
  };

  async ngOnInit() {
    await this.loadUserData();
    this.isLoading.set(false);
  }

  async loadUserData() {
    const user = this.firebaseService.getCurrentUser();
    if (user) {
      const records = await this.firebaseService.getBMIRecords(user.uid);
      if (records.length > 0) {
        this.currentBMI.set(records[0]);
        // Safely access category property
        const category = (records[0] as any)['category'] || 'Normal weight';
        this.selectedCategory.set(category);
      }
    }
    this.recommendations.set(this.allRecommendations);
  }

  onCategoryChange(event: any) {
    const category = event.detail.value;
    this.filterRecommendations(category);
  }

  filterRecommendations(category: string) {
    this.selectedCategory.set(category);
    if (category === 'all') {
      this.recommendations.set(this.allRecommendations);
    } else {
      this.recommendations.set(
        this.allRecommendations.filter(rec => rec.category === category)
      );
    }
  }

  getFilteredRecommendations() {
    if (this.selectedCategory() === 'all') {
      return this.allRecommendations;
    }
    return this.allRecommendations.filter(rec => rec.category === this.selectedCategory());
  }

  getCategoryIcon(category: string): string {
    const icons: { [key: string]: string } = {
      'Underweight': 'trending-up',
      'Normal weight': 'checkmark-circle',
      'Overweight': 'trending-down',
      'Obesity': 'warning'
    };
    return icons[category] || 'help';
  }

  getCategoryColor(category: string): string {
    const colors: { [key: string]: string } = {
      'Underweight': 'warning',
      'Normal weight': 'success',
      'Overweight': 'warning',
      'Obesity': 'danger'
    };
    return colors[category] || 'medium';
  }
}