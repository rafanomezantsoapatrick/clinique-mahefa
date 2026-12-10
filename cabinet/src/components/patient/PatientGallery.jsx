const galleryItems = [
  {
    id: 1,
    title: 'Blanchiment dentaire',
    description: 'Un sourire éclatant en une séance, avec des produits sûrs et indolores.',
    image: '/images/blanchiment.jpg'
  },
  {
    id: 2,
    title: 'Détartrage professionnel',
    description: 'Nettoyage complet et prévention des maladies parodontales.',
    image: '/images/detartrage.jpg'
  },
  {
    id: 3,
    title: 'Soins des caries',
    description: 'Traitement esthétique et durable avec des matériaux biocompatibles.',
    image: '/images/soins.jpg'
  },
  {
    id: 4,
    title: 'Orthodontie invisible',
    description: 'Alignez vos dents discrètement avec des gouttières transparentes.',
    image: '/images/orthodontie.jpg'
  },
  {
    id: 5,
    title: 'Implantologie',
    description: 'Remplacez une dent manquante avec un implant durable et naturel.',
    image: '/images/implantologie.jpg'
  },
  {
    id: 6,
    title: 'Urgences dentaires',
    description: 'Prise en charge rapide pour les douleurs et traumatismes.',
    image: '/images/urgences.jpg'
  }
]

export default function PatientGallery() {
  return (
    <>
      <section className="patient-hero" style={{ padding: '24px 28px' }}>
        <div className="patient-hero-text">
          <p className="patient-hero-greeting">Nos soins</p>
          <h2 className="patient-hero-title">Galerie des soins <span>✦</span></h2>
          <p className="patient-hero-subtitle">
            Découvrez les soins proposés par la Clinique Mahefa. Chaque soin est réalisé par notre équipe de praticiens expérimentés.
          </p>
        </div>
      </section>

      <section className="patient-section">
        <div className="patient-gallery">
          {galleryItems.map((item, idx) => (
            <div
              key={item.id}
              className="patient-gallery-item"
              style={{ animationDelay: `${idx * 0.05}s` }}
            >
              <div className="patient-gallery-visual">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  onError={(e) => {
                    e.target.style.display = 'none'
                    e.target.parentElement.style.background = 'linear-gradient(135deg, #e8f4ed, #dcece5)'
                    e.target.parentElement.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#1c6b55;font-size:40px;">🦷</div>'
                  }}
                />
              </div>
              <div className="patient-gallery-caption">
                <h4>{item.title}</h4>
                <p>{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
