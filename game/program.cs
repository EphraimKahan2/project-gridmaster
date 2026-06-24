using System;
using System.Collections.Generic;
using System.Net;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

class Program
{
    // רשימה שתחזיק את כל הלקוחות המחוברים
    private static List<WebSocket> _clients = new List<WebSocket>();

    static async Task Main(string[] args)
    {
        HttpListener listener = new HttpListener();

        // הסימן * אומר לשרת להקשיב לכל מחשב ברשת ולא רק ל-localhost
        listener.Prefixes.Add("http://*:8080/");
        listener.Start();
        Console.WriteLine("======= C# GridMaster Server =======");
        Console.WriteLine("Server started on port 8080...");
        Console.WriteLine("Listening for connections from ANY computer on the LAN...");

        while (true)
        {
            HttpListenerContext context = await listener.GetContextAsync();
            if (context.Request.IsWebSocketRequest)
            {
                ProcessWebSocket(context);
            }
            else
            {
                context.Response.StatusCode = 400;
                context.Response.Close();
            }
        }
    }

    private static async void ProcessWebSocket(HttpListenerContext context)
    {
        HttpListenerWebSocketContext wsContext = await context.AcceptWebSocketAsync(null);
        WebSocket webSocket = wsContext.WebSocket;

        lock (_clients)
        {
            _clients.Add(webSocket);
        }

        // קביעת תפקיד לפי סדר ההתחברות
        string role = _clients.Count == 1 ? "O" : (_clients.Count == 2 ? "X" : "Spectator");
        Console.WriteLine($"[CONNECTED] Player connected from {context.Request.RemoteEndPoint}. Assigned role: {role}");

        // שליחת הודעת אתחול לשחקן עם התפקיד שלו
        string initMsg = $"{{\"type\": \"init\", \"role\": \"{role}\", \"rows\": 6, \"cols\": 6, \"time\": 60}}";
        await SendText(webSocket, initMsg);

        byte[] buffer = new byte[1024 * 4];
        try
        {
            while (webSocket.State == WebSocketState.Open)
            {
                WebSocketReceiveResult result = await webSocket.ReceiveAsync(new ArraySegment<byte>(buffer), CancellationToken.None);

                if (result.MessageType == WebSocketMessageType.Text)
                {
                    string message = Encoding.UTF8.GetString(buffer, 0, result.Count);
                    Console.WriteLine($"[BROADCAST] Received data, relaying to other players...");

                    // הפצת המהלך לכל השחקנים האחרים בקבוצה
                    await Broadcast(message, webSocket);
                }
                else if (result.MessageType == WebSocketMessageType.Close)
                {
                    break;
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[ERROR] {ex.Message}");
        }
        finally
        {
            lock (_clients) { _clients.Remove(webSocket); }
            Console.WriteLine($"[DISCONNECTED] A player left the game.");
        }
    }

    private static async Task Broadcast(string message, WebSocket sender)
    {
        byte[] buffer = Encoding.UTF8.GetBytes(message);
        List<WebSocket> targets;
        lock (_clients) { targets = new List<WebSocket>(_clients); }

        foreach (var client in targets)
        {
            if (client.State == WebSocketState.Open && client != sender)
            {
                await client.SendAsync(new ArraySegment<byte>(buffer), WebSocketMessageType.Text, true, CancellationToken.None);
            }
        }
    }

    private static Task SendText(WebSocket ws, string text)
    {
        byte[] buffer = Encoding.UTF8.GetBytes(text);
        return ws.SendAsync(new ArraySegment<byte>(buffer), WebSocketMessageType.Text, true, CancellationToken.None);
    }
}