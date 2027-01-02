import { useState } from 'react'
import { Outlet } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';

const PublicLayout = () => {
   const [hideContainer, setHideContainer] = useState(false);

  return (
    <div>
      <Header />

      <div className={`${hideContainer ? "" : "container"}`}>
        <Outlet context={{ hideContainer, setHideContainer }} />
      </div>
      
      <Footer />
    </div>
  )
}

export default PublicLayout;