'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { brand } from '@sanidhyam/shared';
import {
  AlertBanner,
  Breadcrumb,
  Button,
  Footer,
  Input,
  Navbar,
  PhoneInput,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';

import { apiFetch } from '@/lib/api';

const contactSchema = z.object({
  name: z.string().min(2, 'Please enter your full name.'),
  email: z.string().email('Please enter a valid email address.'),
  phone: z.string().min(10, 'Please enter a valid 10-digit mobile number.'),
  city: z.string().min(1, 'Please select a city.'),
  topic: z.string().min(1, 'Please choose what you need help with.'),
  message: z.string().min(10, 'Please share a few details (at least 10 characters).'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export default function ContactPage() {
  const { showToast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      city: 'Thiruvananthapuram',
      topic: 'Request Care for a Parent',
    },
  });

  const onSubmit = async (values: ContactFormValues) => {
    try {
      await apiFetch('/enquiries', {
        method: 'POST',
        body: JSON.stringify({
          fullName: values.name,
          email: values.email,
          phone: values.phone,
          city: values.city,
          serviceInterest: values.topic,
          message: values.message,
        }),
      });
      setSubmitted(true);
      showToast({
        title: 'Enquiry received',
        description: 'A Sanidhyam coordinator will contact your family within 2 hours.',
        tone: 'success',
      });
      reset();
    } catch (err) {
      showToast({
        title: 'Could not send enquiry',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'danger',
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text-primary">
      <Navbar variant="overlay" />
      <main className="flex-1">
        <section data-nav-theme="dark" className="bg-black text-white pt-24">
          <div className="mx-auto max-w-[1480px] px-6 lg:px-20 py-16 space-y-4">
            <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Contact' }]} />
            <h1 className="font-display text-h1 sm:text-display font-extralight text-white">
              Talk to a Sanidhyam Coordinator
            </h1>
            <p className="text-body-lg font-light text-neutral-300 max-w-2xl">
              Need help arranging elderly companionship, dementia care, or home nursing for your parents? Send an
              enquiry and our coordinator will guide you.
            </p>
          </div>
        </section>

        <section data-nav-theme="light" className="bg-white text-neutral-950">
          <div className="mx-auto max-w-[1480px] px-6 lg:px-20 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-6">
              <div className="border border-neutral-200 bg-neutral-50 p-6 space-y-5">
                <h2 className="font-display text-h3 font-light text-neutral-950">Care Coordination Desk</h2>
                <div className="space-y-4 text-body text-neutral-600">
                  <p className="flex items-start gap-3">
                    <Phone className="h-5 w-5 text-primary-700 shrink-0 mt-1" />
                    <span>
                      <strong className="block text-neutral-950">Family Helpline (8 AM – 9 PM IST)</strong>
                      {brand.supportPhone}
                    </span>
                  </p>
                  <p className="flex items-start gap-3">
                    <Phone className="h-5 w-5 text-primary-700 shrink-0 mt-1" />
                    <span>
                      <strong className="block text-neutral-950">24/7 Senior SOS Desk</strong>
                      {brand.sosPhone}
                    </span>
                  </p>
                  <p className="flex items-start gap-3">
                    <Mail className="h-5 w-5 text-primary-700 shrink-0 mt-1" />
                    <span>
                      <strong className="block text-neutral-950">Email Support</strong>
                      {brand.supportEmail}
                    </span>
                  </p>
                  <p className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-primary-700 shrink-0 mt-1" />
                    <span>
                      <strong className="block text-neutral-950">Service Hubs</strong>
                      Thiruvananthapuram · Kochi · Bengaluru · Chennai
                    </span>
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="border border-neutral-200 bg-white p-6 sm:p-8 space-y-6">
                <h2 className="font-display text-h3 font-light text-neutral-950">Send an Enquiry</h2>

                {submitted && (
                  <AlertBanner
                    tone="success"
                    title="Thank you for contacting Sanidhyam"
                    description="Your enquiry has been logged. Our coordinator can convert it directly into a Care Request."
                    onDismiss={() => setSubmitted(false)}
                  />
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Full Name"
                      placeholder="Siddharth Menon"
                      error={errors.name?.message}
                      required
                      {...register('name')}
                    />
                    <Input
                      label="Email Address"
                      type="email"
                      placeholder="name@example.in"
                      error={errors.email?.message}
                      required
                      {...register('email')}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <PhoneInput error={errors.phone?.message} required {...register('phone')} />
                    <Select
                      label="City"
                      error={errors.city?.message}
                      options={[
                        { label: 'Thiruvananthapuram', value: 'Thiruvananthapuram' },
                        { label: 'Kochi', value: 'Kochi' },
                        { label: 'Bengaluru', value: 'Bengaluru' },
                        { label: 'Chennai', value: 'Chennai' },
                      ]}
                      {...register('city')}
                    />
                  </div>

                  <Select
                    label="How can we help?"
                    error={errors.topic?.message}
                    options={[
                      { label: 'Request Care for a Parent', value: 'Request Care for a Parent' },
                      { label: 'Join as a Care Partner', value: 'Join as a Care Partner' },
                      { label: 'Post-Surgery or Nursing Support', value: 'Post-Surgery or Nursing Support' },
                      { label: 'General Feedback', value: 'General Feedback' },
                    ]}
                    {...register('topic')}
                  />

                  <Textarea
                    label="Senior Care Details"
                    placeholder="Share your parent’s age, mobility level, preferred shift hours, or health conditions..."
                    error={errors.message?.message}
                    {...register('message')}
                  />

                  <Button type="submit" size="lg" loading={isSubmitting} leftIcon={<CheckCircle2 className="h-5 w-5" />}>
                    Submit Enquiry
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
