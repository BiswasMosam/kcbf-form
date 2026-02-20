import { Component, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

type MembershipFormModel = {
  name: string;
  ekda: string;
  email: string;
  whatsapp: string;
  dob: string;
  companyName: string;
  businessProfile: string;
  workingSince: number | null;
  linkedinUrl: string;
  websiteUrl: string;
};

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnDestroy {
  private readonly http = inject(HttpClient);

  protected readonly apiUrl = 'http://localhost:5000/api/members';
  protected readonly emailPattern = '^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$';
  protected readonly whatsappPattern = '^[0-9]{10}$';
  protected readonly yearMin = 1900;
  protected readonly yearMax = new Date().getFullYear();

  protected photoPreviewUrl: string | null = null;
  protected photoFileName = '';
  protected selectedPhotoFile: File | null = null;

  protected isSubmitting = false;
  protected isSubmittedSuccessfully = false;
  protected submitMessage = '';
  protected submitError = '';

  protected readonly formData: MembershipFormModel = {
    name: '',
    ekda: '',
    email: '',
    whatsapp: '',
    dob: '',
    companyName: '',
    businessProfile: '',
    workingSince: null,
    linkedinUrl: '',
    websiteUrl: ''
  };

  protected selectedIndustries: string[] = [];
  protected selectedInterests: string[] = [];

  protected readonly ekdaOptions = [
    'Life Member',
    'Associate Member',
    'Corporate Member'
  ];

  protected readonly industries = [
    'Agriculture & Farming',
    'Automotive & Transportation',
    'Banking & Financial Services',
    'Chartered Accountant',
    'Construction & Real Estate',
    'Consulting & Professional Services',
    'Education & Training',
    'Energy & Utilities',
    'Engineering & Manufacturing',
    'Entertainment & Media',
    'Food & Beverage',
    'Healthcare & Pharmaceuticals',
    'Hospitality & Tourism',
    'Information Technology & Software',
    'Insurance',
    'Legal Services',
    'Logistics & Supply Chain',
    'Marketing & Advertising',
    'Medical Professional',
    'Mining & Metals',
    'Non-Profit & NGO',
    'Pharmaceuticals & Biotechnology',
    'Printing & Publishing',
    'Retail & E-commerce',
    'Telecommunications',
    'Textile & Apparel',
    'Trading & Import-Export',
    'Travel & Aviation',
    'Wellness & Fitness',
    'Other'
  ];

  protected readonly interests = [
    'Music',
    'Cricket',
    'Movies & Cinema',
    'Sports & Fitness',
    'Reading & Literature',
    'Travel & Adventure',
    'Food & Cooking',
    'Technology & Gadgets',
    'Art & Painting',
    'Photography',
    'Dance & Theater',
    'Gaming & E-sports',
    'Gardening & Nature',
    'Fashion & Style',
    'Volunteering & Social Service',
    'Business & Entrepreneurship',
    'Writing & Blogging',
    'Music & Musical Instruments',
    'Yoga & Meditation',
    'Automobiles & Bikes',
    'Football & Soccer',
    'Tennis & Badminton',
    'Chess & Board Games',
    'History & Archaeology',
    'Science & Innovation',
    'Politics & Current Affairs',
    'Pets & Animals',
    'Astronomy & Space',
    'Crafts & DIY',
    'Other'
  ];

  protected onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      this.removePhoto(false);
      return;
    }

    if (this.photoPreviewUrl) {
      URL.revokeObjectURL(this.photoPreviewUrl);
    }

    this.photoPreviewUrl = URL.createObjectURL(file);
    this.photoFileName = file.name;
    this.selectedPhotoFile = file;
    this.submitError = '';
  }

  protected removePhoto(clearInput: boolean = true): void {
    if (this.photoPreviewUrl) {
      URL.revokeObjectURL(this.photoPreviewUrl);
    }

    this.photoPreviewUrl = null;
    this.photoFileName = '';
    this.selectedPhotoFile = null;

    if (clearInput) {
      const input = document.getElementById('photoUpload') as HTMLInputElement | null;
      if (input) {
        input.value = '';
      }
    }
  }

  protected isItemSelected(collection: string[], value: string): boolean {
    return collection.includes(value);
  }

  protected onIndustryToggle(value: string, event: Event): void {
    this.toggleSelection(this.selectedIndustries, value, event);
  }

  protected onInterestToggle(value: string, event: Event): void {
    this.toggleSelection(this.selectedInterests, value, event);
  }

  protected canSubmit(): boolean {
    return (
      this.formData.name.trim().length > 0 &&
      this.formData.ekda.length > 0 &&
      new RegExp(this.emailPattern).test(this.formData.email.trim()) &&
      new RegExp(this.whatsappPattern).test(this.formData.whatsapp.trim()) &&
      this.formData.dob.length > 0 &&
      this.formData.companyName.trim().length > 0 &&
      this.formData.businessProfile.trim().length > 0 &&
      !!this.formData.workingSince &&
      this.formData.workingSince >= this.yearMin &&
      this.formData.workingSince <= this.yearMax &&
      this.selectedIndustries.length > 0 &&
      this.selectedInterests.length > 0 &&
      !!this.selectedPhotoFile
    );
  }

  protected onWhatsappInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digitsOnly = input.value.replace(/\D/g, '').slice(0, 10);
    this.formData.whatsapp = digitsOnly;
    input.value = digitsOnly;
  }

  protected onSubmit(form: NgForm): void {
    this.submitMessage = '';
    this.submitError = '';

    if (form.invalid || !this.canSubmit()) {
      form.control.markAllAsTouched();
      this.submitError = 'Please complete all required fields and selections before submitting.';
      return;
    }

    if (!this.selectedPhotoFile) {
      this.submitError = 'Please upload your photo.';
      return;
    }

    const payload = new FormData();
    payload.append('name', this.formData.name.trim());
    payload.append('ekda', this.formData.ekda);
    payload.append('email', this.formData.email.trim());
    payload.append('whatsapp', this.formData.whatsapp.trim());
    payload.append('dob', this.formData.dob);
    payload.append('company_name', this.formData.companyName.trim());
    payload.append('industries', JSON.stringify(this.selectedIndustries));
    payload.append('business_profile', this.formData.businessProfile.trim());
    payload.append('working_since', String(this.formData.workingSince));
    payload.append('photo', this.selectedPhotoFile);
    payload.append('interests', JSON.stringify(this.selectedInterests));
    payload.append('linkedin_url', this.formData.linkedinUrl.trim());
    payload.append('website_url', this.formData.websiteUrl.trim());

    this.isSubmitting = true;

    this.http.post<{ message: string }>(this.apiUrl, payload).subscribe({
      next: (response) => {
        this.submitMessage = response.message || 'Form submitted successfully.';
        this.isSubmittedSuccessfully = true;
        this.resetForm(form);
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        this.isSubmitting = false;
      },
      error: (error) => {
        this.submitError = error?.error?.message || 'Submission failed. Please try again.';
        this.isSubmitting = false;
      }
    });
  }

  protected startNewResponse(): void {
    this.isSubmittedSuccessfully = false;
    this.submitMessage = '';
    this.submitError = '';
    this.resetForm();
  }

  private toggleSelection(collection: string[], value: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;

    if (checked && !collection.includes(value)) {
      collection.push(value);
      return;
    }

    if (!checked) {
      const index = collection.indexOf(value);
      if (index >= 0) {
        collection.splice(index, 1);
      }
    }
  }

  private resetForm(form?: NgForm): void {
    this.formData.name = '';
    this.formData.ekda = '';
    this.formData.email = '';
    this.formData.whatsapp = '';
    this.formData.dob = '';
    this.formData.companyName = '';
    this.formData.businessProfile = '';
    this.formData.workingSince = null;
    this.formData.linkedinUrl = '';
    this.formData.websiteUrl = '';
    this.selectedIndustries = [];
    this.selectedInterests = [];
    this.removePhoto();
    if (form) {
      form.resetForm({
        name: '',
        ekda: '',
        email: '',
        whatsapp: '',
        dob: '',
        companyName: '',
        businessProfile: '',
        workingSince: null,
        linkedinUrl: '',
        websiteUrl: ''
      });
    }
  }

  ngOnDestroy(): void {
    if (this.photoPreviewUrl) {
      URL.revokeObjectURL(this.photoPreviewUrl);
    }
  }
}
