const nodemailer = require("nodemailer");

/**
 * Configure email transporter
 */
const createTransporter = () => {
  // Check if defaults are still there
  if (
    !process.env.EMAIL_USER || 
    !process.env.EMAIL_PASS || 
    process.env.EMAIL_USER === "your-email@gmail.com" ||
    process.env.EMAIL_PASS === "your-app-password"
  ) {
      console.warn("⚠️ IMPORTANT: Email service is NOT active yet because credentials are still placeholders in .env");
      return null;
  }

  return nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

/**
 * Send professional proposal confirmation email to freelancer
 */
const sendProposalEmail = async (freelancerEmail, freelancerName, jobTitle, bidAmount) => {
  const transporter = createTransporter();
  
  if (!transporter) return;

  const mailOptions = {
    from: `"Freelancer Platform" <${process.env.EMAIL_USER}>`,
    to: freelancerEmail,
    subject: `Application Success: ${jobTitle}`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; background-color: #f8fafc; padding: 40px; border-radius: 12px; border: 1px solid #e2e8f0;">
        <h2 style="color: #0d9488; margin-bottom: 20px;">Your Proposal has been Submitted!</h2>
        <p style="font-size: 16px; line-height: 1.5;">Hi <strong>${freelancerName}</strong>,</p>
        <p style="font-size: 16px; line-height: 1.5;">Fantastic news! Your proposal for the job "<strong>${jobTitle}</strong>" has been successfully received by the client.</p>
        
        <div style="background-color: #ffffff; padding: 24px; border-radius: 8px; border: 1px solid #cbd5e1; margin: 24px 0;">
          <h3 style="margin-top: 0; color: #334155; font-size: 18px;">Your Bid Summary:</h3>
          <p style="margin: 8px 0;"><strong>Job:</strong> ${jobTitle}</p>
          <p style="margin: 8px 0;"><strong>Bid Amount:</strong> $${bidAmount}</p>
          <p style="margin: 8px 0;"><strong>Status:</strong> Pending Review</p>
        </div>

        <p style="font-size: 16px; line-height: 1.5;">The client will review your application soon. You can track the status of your proposal in your dashboard.</p>
        
        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 14px; color: #64748b; text-align: center;">
          <p>This is an automated notification from Freelancer Platform.</p>
          <p>© 2026 Freelancer Platform Team</p>
        </div>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ SUCCESS: Proposal confirmation email sent to", freelancerEmail);
    return true;
  } catch (error) {
    console.error("❌ EMAIL ERROR: Failed to send to", freelancerEmail);
    console.error("Reason:", error.message);
    if (error.message.includes("Invalid login")) {
        console.error("👉 RECOMMENDATION: Your Gmail password was REJECTED. You must use an 'App Password' instead of your regular password.");
    }
    return false;
  }
};

module.exports = { sendProposalEmail };
