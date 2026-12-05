<?php

define('FLIGHT_SKIP_START', true);

$args = array_slice($argv ?? [], 1);
$allowedFlags = ['--force', '-f', '-h', '--help'];
if (in_array('--help', $args, true) || in_array('-h', $args, true)) {
    echo "Usage: php scripts/sync_formulas_to_mariadb.php [--force|-f]\n";
    exit(0);
}
foreach ($args as $arg) {
    if (!in_array($arg, $allowedFlags, true)) {
        fwrite(STDERR, "[ERROR] Unknown option: {$arg}\nUsage: php scripts/sync_formulas_to_mariadb.php [--force|-f]\n");
        exit(1);
    }
}

require_once __DIR__ . '/../app/config/bootstrap.php';

$force = in_array('--force', $args, true) || in_array('-f', $args, true);

echo "========================================================\n";
echo "    TERRA FORMULA HASH-BASED MARIADB SYNC              \n";
echo "========================================================\n\n";

try {
    $service = $app->physicsService();
    $res = $service->syncFormulasToDatabase($force);

    $shardsChecked = (int)($res['shards_checked'] ?? 0);
    $shardsChanged = (int)($res['shards_changed'] ?? 0);
    $shardsFailed = (int)($res['shards_failed'] ?? 0);
    $formulasSynced = (int)($res['formulas_synced'] ?? 0);

    echo "    Shards Checked: {$shardsChecked}\n";
    echo "    Shards Changed: {$shardsChanged}\n";
    echo "    Shards Failed:  {$shardsFailed}\n";
    echo "    Formulas Synced: {$formulasSynced}\n";
    if (!empty($service->lastDbError)) {
        echo "    [WARN] Last DB Error: {$service->lastDbError}\n";
    }
    if ($shardsFailed > 0) {
        foreach (($res['errors'] ?? []) as $errMsg) {
            fwrite(STDERR, "    [ERROR] {$errMsg}\n");
        }
        echo "========================================================\n";
        exit(1);
    }
} catch (\Throwable $e) {
    fwrite(STDERR, "    [ERROR] " . $e->getMessage() . " in " . $e->getFile() . ":" . $e->getLine() . "\n");
    exit(1);
}
echo "========================================================\n";
