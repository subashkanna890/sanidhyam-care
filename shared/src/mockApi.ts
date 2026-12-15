import {
  attendanceRecords,
  blogPosts,
  careLogs,
  carePartners,
  careRequests,
  chatThreads,
  elderProfiles,
  faqs,
  notifications,
  platformStats,
  reviews,
  serviceCategories,
  sosAlerts,
  testimonials,
} from './mockData';
import type { CareLogEntry, CarePartnerProfile, CareRequest, ElderProfile, ServiceCategorySlug } from './types';

const delay = (ms = 160) => new Promise((resolve) => setTimeout(resolve, ms));

export const formatInr = (amount: number): string =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);

export const mockApi = {
  async getPlatformStats() {
    await delay(100);
    return platformStats;
  },

  async getServices() {
    await delay();
    return serviceCategories;
  },

  async getServiceBySlug(slug: ServiceCategorySlug) {
    await delay();
    return serviceCategories.find((s) => s.slug === slug) ?? null;
  },

  async getCarePartners(): Promise<CarePartnerProfile[]> {
    await delay();
    return carePartners;
  },

  async getElders(): Promise<ElderProfile[]> {
    await delay();
    return elderProfiles;
  },

  async getCareRequests(): Promise<CareRequest[]> {
    await delay();
    return careRequests;
  },

  async getAttendance() {
    await delay();
    return attendanceRecords;
  },

  async getCareLogs(): Promise<CareLogEntry[]> {
    await delay();
    return careLogs;
  },

  async getReviews(partnerId?: string) {
    await delay();
    if (!partnerId) return reviews;
    return reviews.filter((r) => r.partnerId === partnerId);
  },

  async getTestimonials() {
    await delay();
    return testimonials;
  },

  async getBlogPosts() {
    await delay();
    return blogPosts;
  },

  async getBlogPostBySlug(slug: string) {
    await delay();
    return blogPosts.find((b) => b.slug === slug) ?? null;
  },

  async getFaqs() {
    await delay();
    return faqs;
  },

  async getNotifications() {
    await delay();
    return notifications;
  },

  async getChatThreads() {
    await delay();
    return chatThreads;
  },

  async getSosAlerts() {
    await delay();
    return sosAlerts;
  },
};
