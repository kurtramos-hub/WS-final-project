<?php
// Copy this file to mail.php and fill in your own values.
// mail.php holds a password, so it is private and is not saved in git.
return [
    // 'smtp' = send a real email through Gmail, 'mail' = PHP mail(), 'log' = only write the link to logs/reset-links.log
    'mode'            => 'smtp',

    // The address of the website (the Next.js app). The email link starts with this.
    'app_url'         => 'http://localhost:3000',

    // Gmail settings. smtp_pass is a Google "App password", NOT your normal Gmail password.
    'from_email'      => 'waynelawrence.mendaje@hcdc.edu.ph',
    'from_name'       => 'Class Bulletin',
    'smtp_host'       => 'smtp.gmail.com',
    'smtp_port'       => 465,        // 465 with 'ssl', or 587 with 'tls'
    'smtp_secure'     => 'ssl',
    'smtp_user'       => 'waynelawrence.mendaje@hcdc.edu.ph',
    'smtp_pass'       => 'ioki qiav ivxk uyit',

    // Set to false only if the log says "certificate verify failed". Local testing only.
    'smtp_verify_ssl' => true,
];