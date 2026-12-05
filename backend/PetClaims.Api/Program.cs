using Microsoft.EntityFrameworkCore;
using PetClaims.Api.Data;
using PetClaims.Api.Repositories;
using PetClaims.Api.Services;
using PetClaims.Api.Middleware;

var builder = WebApplication.CreateBuilder(args);

// --------------------------------------------------
// CONTROLLERS
// --------------------------------------------------

builder.Services.AddControllers();

// --------------------------------------------------
// OPENAPI / SWAGGER
// --------------------------------------------------

builder.Services.AddOpenApi();

// --------------------------------------------------
// DATABASE - EF CORE + POSTGRESQL
// --------------------------------------------------

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString(
            "DefaultConnection")));

// --------------------------------------------------
// REPOSITORIES
// --------------------------------------------------

builder.Services.AddScoped<IClaimRepository, ClaimRepository>();

builder.Services.AddScoped<IPolicyRepository, PolicyRepository>();

// --------------------------------------------------
// SERVICES
// --------------------------------------------------

builder.Services.AddScoped<IClaimService, ClaimService>();

builder.Services.AddScoped<IPolicyService, PolicyService>();

builder.Services.AddScoped<IExcelService, ExcelService>();

// --------------------------------------------------
// CORS - ANGULAR FRONTEND
// --------------------------------------------------

builder.Services.AddCors(options =>
{
    options.AddPolicy(
        "AngularClient",
        policy =>
        {
            policy
                .WithOrigins("http://localhost:4200")
                .AllowAnyHeader()
                .AllowAnyMethod();
        });
});

// --------------------------------------------------
// BUILD APPLICATION
// --------------------------------------------------

var app = builder.Build();

// --------------------------------------------------
// SWAGGER
// --------------------------------------------------

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/openapi/v1.json",
            "Pet Claims API v1");

        options.DefaultModelsExpandDepth(-1);
    });
}

// --------------------------------------------------
// GLOBAL EXCEPTION HANDLING
// --------------------------------------------------

app.UseMiddleware<GlobalExceptionMiddleware>();

// app.UseHttpsRedirection();

app.UseCors("AngularClient");

app.UseAuthorization();

app.MapControllers();

// --------------------------------------------------
// RUN APPLICATION
// --------------------------------------------------

app.Run();