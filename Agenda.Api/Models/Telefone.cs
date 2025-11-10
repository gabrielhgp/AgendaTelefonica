namespace Agenda.Api.Models;

public class Telefone
{
    public long Id { get; set; }
    public long ContatoId { get; set; }
    public string Numero { get; set; } = "";
    public Contato? Contato { get; set; }
}
