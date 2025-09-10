import express from 'express';
import { supabase } from '../config/supabase.js';
import { Resend } from 'resend';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const RESEND_FROM_EMAIL = process.env.RESEND_FROM || 'onboarding@resend.dev';

// Helper function to validate email format
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// POST /leads - Capture email and send welcome email
router.post('/', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Invalid email format.' });
    }

    console.log(\`Attempting to save lead: ${email}`);

    // Save email to Supabase
    const { data, error } = await supabase
      .from('leads')
      .insert([{ email }])
      .select()
      .single();

    if (error) {
      if (error.code === '23505') { // Unique violation code
        console.warn(\`Duplicate email subscription attempt: ${email}`);
        return res.status(409).json({ message: 'This email is already subscribed.' });
      }
      console.error('Supabase error saving lead:', error);
      return res.status(500).json({ message: 'Failed to save email. Please try again later.' });
    }

    console.log('Lead saved successfully:', data.id);

    // Send welcome email via Resend
    if (resend) {
      try {
        await resend.emails.send({
          from: RESEND_FROM_EMAIL,
          to: email,
          subject: 'Welcome to GrowthKins!',
          html: `
            <p>Hello,</p>
            <p>Thank you for subscribing to GrowthKins! We're excited to have you on board.</p>
            <p>Stay tuned for updates, insights, and early access to our new features designed to help you track and support your child's growth journey.</p>
            <p>Best regards,</p>
            <p>The GrowthKins Team</p>
          `,
        });
        console.log(`Welcome email sent to: ${email}`);
      } catch (resendError) {
        console.error('Resend email error:', resendError);
        // Do not return error to user, as the lead was already saved
      }
    } else {
      console.warn('Resend is not configured. Welcome email not sent.');
    }

    res.status(201).json({ message: 'Subscription successful!' });

  } catch (error) {
    console.error('Server error in /leads endpoint:', error);
    res.status(500).json({ message: 'An unexpected error occurred.' });
  }
});

export default router;