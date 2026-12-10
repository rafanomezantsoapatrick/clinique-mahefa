<?php
require __DIR__ . '/../vendor/autoload.php';
ini_set('display_errors', '1');
ini_set('display_startup_errors', '1');
error_reporting(E_ALL);

use App\Config;
use App\Router;
use App\Data\Users;

Config::load();
Users::initAdmin();

$router = new Router();

// Accueil -> login
$router->get('/', function() { header('Location: /login.html'); exit; });

// Health
$router->get('/api/health', function() {
    echo json_encode(['ok' => true, 'service' => 'cabinet-php']);
});

// Charger les routes
(require __DIR__ . '/../src/Routes/Auth.php')($router);
(require __DIR__ . '/../src/Routes/Patients.php')($router);
(require __DIR__ . '/../src/Routes/Appointments.php')($router);
(require __DIR__ . '/../src/Routes/Documents.php')($router);
(require __DIR__ . '/../src/Routes/PatientPortal.php')($router);
(require __DIR__ . '/../src/Routes/AI.php')($router);

$router->run();
