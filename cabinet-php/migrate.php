<?php
require 'vendor/autoload.php';

use App\Config;
use App\Data\Database;

Config::load();
$pdo = Database::getInstance();

// 1. Migrer les patients
$json = json_decode(file_get_contents(Config::dataPath()), true);
if (!empty($json['patients'])) {
    $stmt = $pdo->prepare("INSERT OR REPLACE INTO patients (id, name, initials, age, phone, email, concern, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    foreach ($json['patients'] as $p) {
        $stmt->execute([$p['id'], $p['name'], $p['initials'] ?? '', $p['age'] ?? 0, $p['phone'] ?? '', $p['email'] ?? '', $p['concern'] ?? '', $p['color'] ?? '#c7d8d2']);
    }
    echo "Patients migrés : " . count($json['patients']) . "\n";
}

// 2. Migrer les rendez-vous
if (!empty($json['appointments'])) {
    $stmt = $pdo->prepare("INSERT OR REPLACE INTO appointments (id, patient_id, date, time, duration, type, practitioner, status, room) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
    foreach ($json['appointments'] as $a) {
        $stmt->execute([$a['id'], $a['patientId'], $a['date'], $a['time'], $a['duration'] ?? 30, $a['type'] ?? '', $a['practitioner'] ?? '', $a['status'] ?? 'pending', $a['room'] ?? '']);
    }
    echo "Rendez-vous migrés : " . count($json['appointments']) . "\n";
}

// 3. Migrer les documents
if (!empty($json['documents'])) {
    $stmt = $pdo->prepare("INSERT OR REPLACE INTO documents (id, title, text, built_in, rag_enabled) VALUES (?, ?, ?, ?, ?)");
    foreach ($json['documents'] as $d) {
        $stmt->execute([$d['id'], $d['title'], $d['text'], $d['builtIn'] ?? 0, $d['ragEnabled'] ?? 1]);
    }
    echo "Documents migrés : " . count($json['documents']) . "\n";
}

// 4. Migrer les utilisateurs (depuis users.json)
$usersJson = json_decode(file_get_contents(dirname(Config::dataPath()) . '/users.json'), true);
if (!empty($usersJson)) {
    $stmt = $pdo->prepare("INSERT OR REPLACE INTO users (id, email, hash, role, name, created_at) VALUES (?, ?, ?, ?, ?, ?)");
    foreach ($usersJson as $u) {
        $stmt->execute([$u['id'], $u['email'], $u['hash'], $u['role'], $u['name'] ?? '', $u['createdAt'] ?? date('c')]);
    }
    echo "Utilisateurs migrés : " . count($usersJson) . "\n";
}

echo "✅ Migration terminée !\n";
