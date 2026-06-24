var builder = WebApplication.CreateBuilder(args);

var app = builder.Build();

// Get /games
app.MapGet("/games", () => "Hello World!");

app.Run();
