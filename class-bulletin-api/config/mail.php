<?php
// How the "Forgot password" link is delivered. This file holds a password: never commit it.
// See config/mail.example.php for what each line means.
return [
    'mode'            => 'smtp',
    'app_url'         => 'http://localhost:3000',

    'from_email'      => 'waynelawrence.mendaje@hcdc.edu.ph',
    'from_name'       => 'Class Bulletin',
    'smtp_host'       => 'smtp.gmail.com',
    'smtp_port'       => 465,
    'smtp_secure'     => 'ssl',
    'smtp_user'       => 'waynelawrence.mendaje@hcdc.edu.ph',
    'smtp_pass'       => 'ioki qiav ivxk uyit',

    'smtp_verify_ssl' => true,
];