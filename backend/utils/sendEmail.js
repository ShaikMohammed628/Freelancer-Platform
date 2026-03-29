const nodemailer = require("nodemailer");

const sendEmail = async (options) => {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_EMAIL, 
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });

  const message = {
    from: `${process.env.FROM_NAME || "Freelancer Platform"} <${process.env.GMAIL_EMAIL || "noreply@freelancer.com"}>`,
    to: options.email,
    subject: options.subject,
    text: options.message,
    html: options.html,
  };

  const info = await transporter.sendMail(message);
  console.log("Message sent: %s", info.messageId);
};

module.exports = sendEmail;
