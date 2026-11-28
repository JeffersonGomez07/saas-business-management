USE SaaS;
GO

IF OBJECT_ID(N'dbo.PasswordResets', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.PasswordResets (
        Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PasswordResets PRIMARY KEY,
        user_id INT NOT NULL,
        token_hash VARBINARY(32) NOT NULL,
        created_at DATETIME2 NOT NULL CONSTRAINT DF_PasswordResets_created_at DEFAULT SYSDATETIME(),
        expires_at DATETIME2 NOT NULL,
        used_at DATETIME2 NULL,
        CONSTRAINT FK_PasswordResets_Users
            FOREIGN KEY (user_id) REFERENCES dbo.users(id),
        CONSTRAINT UQ_PasswordResets_TokenHash UNIQUE (token_hash)
    );

    CREATE INDEX IX_PasswordResets_User
    ON dbo.PasswordResets(user_id, used_at);
END
GO

PRINT 'Migración de PasswordResets completada.';
GO