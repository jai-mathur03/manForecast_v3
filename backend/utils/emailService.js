const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({  // Fixed: createTransport instead of createTransporter
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const sendEmail = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'noreply@manpowerforecast.com',
      to,
      subject,
      html
    });
    console.log('Email sent successfully');
  } catch (error) {
    console.error('Email sending failed:', error);
  }
};

const sendReminderEmail = async (userEmail, userName, departmentName) => {
  const html = `
    <h2>Forecast Submission Reminder</h2>
    <p>Dear ${userName},</p>
    <p>This is a reminder to submit your manpower forecast for ${departmentName}.</p>
    <p>Please log in to the system and complete your submission.</p>
    <p>Best regards,<br>Manpower Forecast System</p>
  `;
  
  await sendEmail(userEmail, 'Forecast Submission Reminder', html);
};

module.exports = {
  sendEmail,
  sendReminderEmail
};
