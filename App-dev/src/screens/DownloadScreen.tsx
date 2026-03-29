import React from 'react';
import { 
  View, Text, ScrollView, TouchableOpacity, Image,
  SafeAreaView, StyleSheet, Dimensions, TextInput, StatusBar, LayoutAnimation
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PLAYLIST } from '../constants';
import { styles } from '../styles';
import { AppFooter } from '../components/AppFooter';
import { TopNavBar } from '../components/TopNavBar';

const DownloadScreen = ({ 
  audio, isMenuOpen, toggleMenu, activeTab, tabs, currentUser, handleTabPress, toggleHeart, likedSongs, setCurrentScreen,
  handleBack,
  currentScreen, handleLogout, handleOpenAuth, handleOpenSearch, downloadedSongs, toggleDownload,
  dynamicPlaylist
}: any) => {

  const { handlePlayTrack } = audio;
  
  // Lọc bài hát từ playlist dựa trên trạng thái downloadedSongs
  const downloadedTracks = (dynamicPlaylist || []).filter((track: any) => downloadedSongs[track.id]);

  const navigateToPlayer = (trackId: string) => {
    const index = (dynamicPlaylist || []).findIndex((t: any) => t.id === trackId);
    if(index !== -1) {
      handlePlayTrack(index);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setCurrentScreen('player');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* --- Header Đồng Bộ --- */}
      <TopNavBar setCurrentScreen={setCurrentScreen} handleBack={handleBack} currentScreen={currentScreen} 
        handleOpenSearch={handleOpenSearch}
        currentUser={currentUser}
        handleLogout={handleLogout}
        handleOpenAuth={handleOpenAuth}
        toggleMenu={toggleMenu}
        isMenuOpen={isMenuOpen}
      />



      <View style={{ flex: 1 }}>
        {isMenuOpen && (
          <View style={styles.verticalMenuContainer}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {tabs.map((tab: string) => {
                const isActive = activeTab === tab;
                
                let iconName: any = "radio-button-off";
                switch (tab) {
                  case 'Discover': iconName = isActive ? 'compass' : 'compass-outline'; break;
                  case 'Albums': iconName = isActive ? 'albums' : 'albums-outline'; break;
                  case 'Artist': iconName = isActive ? 'person' : 'person-outline'; break;
                  case 'Genre': iconName = isActive ? 'musical-notes' : 'musical-notes-outline'; break;
                  case 'Top Tracks': iconName = isActive ? 'flame' : 'flame-outline'; break;
                  case 'Download': iconName = isActive ? 'cloud-download' : 'cloud-download-outline'; break;
                  case 'Favourites': iconName = isActive ? 'heart' : 'heart-outline'; break;
                  case 'History': iconName = isActive ? 'time' : 'time-outline'; break;
                  default: iconName = isActive ? 'radio-button-on' : 'radio-button-off';
                }

                return (
                  <TouchableOpacity
                    key={tab}
                    onPress={() => handleTabPress(tab)}
                    style={[styles.verticalTabItem, isActive && styles.verticalTabActive]}
                  >
                    <Ionicons
                      name={iconName}
                      size={20}
                      color={isActive ? "#0CD2D1" : "#8E97A6"}
                      style={{ marginRight: 15 }}
                    />
                    <Text style={[styles.verticalTabText, isActive && styles.verticalTabTextActive]}>
                      {tab}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
          
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Downloaded ({downloadedTracks.length})</Text>
          </View>

          {/* Danh sách Downloaded Tracks */}
          <View style={localStyles.listSection}>
            {downloadedTracks.length === 0 ? (
              <View style={{ alignItems: 'center', marginTop: 50 }}>
                <Ionicons name="cloud-download-outline" size={64} color="#383B43" />
                <Text style={{ color: '#6E7480', fontStyle: 'italic', marginTop: 15, textAlign: 'center' }}>
                  Bạn chưa tải bài hát nào.{'\n'}Hãy chạm biểu tượng tải xuống lồng mây để tải về máy nhé.
                </Text>
              </View>
            ) : (
              downloadedTracks.map((item: any, index: number) => {
                return (
                  <TouchableOpacity 
                    key={item.id} 
                    style={localStyles.trackItem}
                    onPress={() => navigateToPlayer(item.id)}
                  >
                    <View style={localStyles.downloadIconContainer}>
                      <Ionicons name="checkmark-circle" size={20} color="#0CD2D1" />
                    </View>
                    <Image source={{ uri: item.artwork || item.cover }} style={localStyles.trackThumb} />
                    <View style={localStyles.trackInfo}>
                      <Text style={localStyles.trackName} numberOfLines={1}>{item.title}</Text>
                      <Text style={localStyles.trackArtist}>{item.artist} • {item.duration}</Text>
                    </View>
                    <TouchableOpacity onPress={() => toggleDownload(item.id)}>
                      <Ionicons name="trash-outline" size={20} color="#FF6347" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
          <AppFooter />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const localStyles = StyleSheet.create({
  listSection: { paddingHorizontal: 16, marginTop: 10 },
  trackItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingVertical: 12, 
    borderBottomWidth: 0.5, 
    borderBottomColor: 'rgba(255,255,255,0.05)' 
  },
  downloadIconContainer: { width: 30, alignItems: 'center' },
  trackThumb: { width: 50, height: 50, borderRadius: 8, marginRight: 15 },
  trackInfo: { flex: 1 },
  trackName: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  trackArtist: { color: '#8E97A6', fontSize: 13, marginTop: 2 },
});

export default DownloadScreen;
