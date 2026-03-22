// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

use tauri_plugin_sql::{Migration, MigrationKind};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![
        Migration {
            version: 1,
            description: "create_initial_tables",
            sql: include_str!("../migrations/001_initial.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "add_config_inventory",
            sql: include_str!("../migrations/002_config_inventory.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "add_advanced_inventory_ledger",
            sql: include_str!("../migrations/003_advanced_inventory.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 4,
            description: "pos_module",
            sql: include_str!("../migrations/004_pos_module.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 5,
            description: "accounting_module",
            sql: include_str!("../migrations/005_accounting_module.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 6,
            description: "daily_closing",
            sql: include_str!("../migrations/006_daily_closing.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 7,
            description: "hr_module",
            sql: include_str!("../migrations/007_hr_module.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 8,
            description: "contact_module",
            sql: include_str!("../migrations/008_contact_module.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 9,
            description: "finance_module",
            sql: include_str!("../migrations/009_finance_module.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 10,
            description: "pos_upgrade",
            sql: include_str!("../migrations/010_pos_upgrade.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 11,
            description: "property_settings_upgrade",
            sql: include_str!("../migrations/011_property_settings_upgrade.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 12,
            description: "auth_persistence",
            sql: include_str!("../migrations/012_auth_persistence.sql"),
            kind: MigrationKind::Up,
        }
    ];

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:karibu.db", migrations)
                .build(),
        )
        .invoke_handler(tauri::generate_handler![greet])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
