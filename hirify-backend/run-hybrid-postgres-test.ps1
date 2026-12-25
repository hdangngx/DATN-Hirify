# Dedicated step 9.4B instance for Windows PowerShell. Does not source .env.local or touch the primary database.
$ErrorActionPreference = 'Stop'

Push-Location $PSScriptRoot
try {
    if ([string]::IsNullOrWhiteSpace($env:POSTGRES_USER)) {
        throw 'Set POSTGRES_USER to the verified local PostgreSQL role (e.g. $env:POSTGRES_USER="postgres")'
    }

    $env:POSTGRES_URL = 'jdbc:postgresql://localhost:5432/jobportal_ml_test?ApplicationName=hirify-hybrid-local'
    $env:SPRING_PROFILES_ACTIVE = 'default'
    $env:SPRING_DATASOURCE_URL = $env:POSTGRES_URL
    $env:SPRING_DATASOURCE_USERNAME = $env:POSTGRES_USER
    $env:SPRING_DATASOURCE_PASSWORD = if ($null -ne $env:POSTGRES_PASSWORD) { $env:POSTGRES_PASSWORD } else { '' }
    $env:SPRING_DATASOURCE_DRIVER_CLASS_NAME = 'org.postgresql.Driver'
    $env:SPRING_SQL_INIT_MODE = 'never'
    $env:SPRING_JPA_HIBERNATE_DDL_AUTO = 'validate'
    $env:SERVER_ADDRESS = '127.0.0.1'
    $env:SERVER_PORT = '8082'
    $env:ML_HYBRID_ENABLED = if (-not [string]::IsNullOrWhiteSpace($env:ML_HYBRID_ENABLED)) { $env:ML_HYBRID_ENABLED } else { 'true' }
    $env:ML_HYBRID_AUTOMATIC_ENABLED = if (-not [string]::IsNullOrWhiteSpace($env:ML_HYBRID_AUTOMATIC_ENABLED)) { $env:ML_HYBRID_AUTOMATIC_ENABLED } else { 'true' }
    $env:ML_MODERATION_ENABLED = 'false'
    $env:ML_HYBRID_BASE_URL = if (-not [string]::IsNullOrWhiteSpace($env:ML_HYBRID_BASE_URL)) { $env:ML_HYBRID_BASE_URL } else { 'http://127.0.0.1:8006' }
    $env:ML_HYBRID_READ_TIMEOUT_MS = '30000'

    if ([string]::IsNullOrWhiteSpace($env:JWT_SECRET)) {
        $bytes = New-Object byte[] 32
        [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
        $env:JWT_SECRET = -join ($bytes | ForEach-Object { $_.ToString('x2') })
    }

    $psqlCmd = Get-Command psql -ErrorAction SilentlyContinue
    $psqlPath = if ($psqlCmd) {
        $psqlCmd.Source
    } else {
        Get-ChildItem -Path 'C:\Program Files\PostgreSQL\*\bin\psql.exe', 'C:\Program Files (x86)\PostgreSQL\*\bin\psql.exe' -ErrorAction SilentlyContinue |
            Sort-Object FullName -Descending |
            Select-Object -First 1 -ExpandProperty FullName
    }

    if ($psqlPath) {
        $env:PGPASSWORD = $env:SPRING_DATASOURCE_PASSWORD
        $rawDb = & $psqlPath -X -h localhost -p 5432 -U $env:POSTGRES_USER -w -d jobportal_ml_test -Atc 'SELECT current_database()'
        $actualDb = if ($null -ne $rawDb) { ($rawDb | Out-String).Trim() } else { '' }
        if ($LASTEXITCODE -ne 0 -or $actualDb -ne 'jobportal_ml_test') {
            throw 'Unexpected database or connection failed; aborting.'
        }
    } else {
        $tcp = New-Object System.Net.Sockets.TcpClient
        try {
            $tcp.Connect('127.0.0.1', 5432)
        } catch {
            throw 'PostgreSQL is not reachable on localhost:5432 and psql.exe was not found.'
        } finally {
            $tcp.Dispose()
        }
        Write-Warning 'psql.exe not found in PATH; skipping psql pre-check (JDBC + Hibernate validate will verify jobportal_ml_test).'
    }

    Write-Host 'Starting loopback backend on port 8082; database jobportal_ml_test; SQL init disabled; schema validate only.'
    & mvn spring-boot:run
    exit $LASTEXITCODE
}
finally {
    Pop-Location
}
