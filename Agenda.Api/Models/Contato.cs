namespace Agenda.Api.Models;

public class Contato
{
    public long Id { get; set; }
    public string Nome { get; set; } = "";
    public int Idade { get; set; }
    public List<Telefone> Telefones { get; set; } = new();
}
