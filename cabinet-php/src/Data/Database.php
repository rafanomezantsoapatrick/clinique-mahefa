<?php
namespace App\Data;

use PDO;
use PDOException;
use App\Config;

class Database
{
    private static ?PDO $instance = null;

    public static function getInstance(): PDO
    {
        if (self::$instance === null) {
            $dbPath = dirname(Config::dataPath()) . '/clinic.db';

            try {
                self::$instance = new PDO('sqlite:' . $dbPath);
                self::$instance->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
                self::$instance->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

                self::migrate(self::$instance);
            } catch (PDOException $e) {
                die('Erreur de connexion SQLite : ' . $e->getMessage());
            }
        }
        return self::$instance;
    }

    private static function migrate(PDO $pdo): void
    {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS patients (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                initials TEXT,
                age INTEGER,
                phone TEXT,
                email TEXT,
                concern TEXT,
                color TEXT
            );

            CREATE TABLE IF NOT EXISTS appointments (
                id TEXT PRIMARY KEY,
                patient_id TEXT NOT NULL,
                date TEXT NOT NULL,
                time TEXT NOT NULL,
                duration INTEGER,
                type TEXT,
                practitioner TEXT,
                status TEXT,
                room TEXT,
                FOREIGN KEY (patient_id) REFERENCES patients(id)
            );

            CREATE TABLE IF NOT EXISTS documents (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                text TEXT NOT NULL,
                built_in INTEGER DEFAULT 0,
                rag_enabled INTEGER DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                hash TEXT NOT NULL,
                role TEXT NOT NULL,
                name TEXT,
                created_at TEXT
            );
        ");
    }
}
